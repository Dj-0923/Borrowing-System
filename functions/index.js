const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { buildCheckoutChatMessage } = require('./checkout-chat-message');
const {
  buildReservationCancelledMessage,
} = require('./reservation-cancellation');

initializeApp();

const db = getFirestore();
const region = 'asia-southeast1';
const defaultPreferences = {
  requestUpdatesEnabled: true,
  returnRemindersEnabled: true,
  pushNotificationsEnabled: true,
};

function preferencesFor(account) {
  return { ...defaultPreferences, ...(account.notificationPreferences || {}) };
}

function dateInManila(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function hourlyDueTimestamp(endAt) {
  if (typeof endAt !== 'string') return null;
  const localMatch = endAt.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/);
  if (localMatch) {
    const [, year, month, day, hour, minute, second = '0'] = localMatch;
    return Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour) - 8,
      Number(minute),
      Number(second),
    );
  }
  const parsed = Date.parse(endAt);
  return Number.isFinite(parsed) ? parsed : null;
}

function manilaHour(date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  return Number(parts.find((part) => part.type === 'hour')?.value || 0);
}

function itemTitle(loan) {
  return loan.name || 'your requested item';
}

async function notifyBorrower({
  borrowerUid,
  notificationId,
  title,
  message,
  type,
  loanId,
  preferenceKey,
}) {
  if (typeof borrowerUid !== 'string' || !borrowerUid) return;

  const accountRef = db.collection('accounts').doc(borrowerUid);
  const accountSnapshot = await accountRef.get();
  if (!accountSnapshot.exists) return;

  const preferences = preferencesFor(accountSnapshot.data());
  if (!preferences[preferenceKey]) return;

  const notificationRef = accountRef.collection('notifications').doc(notificationId);
  const created = await db.runTransaction(async (transaction) => {
    const existing = await transaction.get(notificationRef);
    if (existing.exists) return existing.data().pushSent !== true;
    transaction.create(notificationRef, {
      id: notificationId,
      loanId,
      type,
      title,
      message,
      isRead: false,
      pushSent: false,
      timestamp: FieldValue.serverTimestamp(),
    });
    return true;
  });
  if (!created) return;

  let pushSent = false;
  if (preferences.pushNotificationsEnabled) {
    const deviceSnapshots = await accountRef.collection('devices').get();
    const devices = deviceSnapshots.docs
      .map((document) => ({ ref: document.ref, token: document.data().token }))
      .filter((device) => typeof device.token === 'string' && device.token);

    for (let offset = 0; offset < devices.length; offset += 500) {
      const batch = devices.slice(offset, offset + 500);
      const response = await getMessaging().sendEachForMulticast({
        tokens: batch.map((device) => device.token),
        notification: { title, body: message },
        data: { notificationId, type, loanId },
        android: {
          priority: 'high',
          notification: { channelId: 'lendy_alerts' },
        },
      });
      pushSent = pushSent || response.successCount > 0;

      const invalidTokenCodes = new Set([
        'messaging/invalid-registration-token',
        'messaging/registration-token-not-registered',
      ]);
      await Promise.all(
        response.responses.map((result, index) => {
          if (result.success || !invalidTokenCodes.has(result.error?.code)) {
            return Promise.resolve();
          }
          return batch[index].ref.delete();
        }),
      );
    }
  }

  await notificationRef.update({ pushSent });
}

async function postCheckoutSystemMessage(loanId, loan) {
  const borrowerUid = loan.borrowerUid;
  if (typeof borrowerUid !== 'string' || !borrowerUid) return;

  const checkedOutAt = Number(loan.checkedOutAt);
  const text = buildCheckoutChatMessage(loan, checkedOutAt);
  const chatRef = db.collection('chats').doc(borrowerUid);
  const messageRef = chatRef.collection('messages').doc(`checkout_${loanId}`);
  const accountSnapshot = await db.collection('accounts').doc(borrowerUid).get();
  const account = accountSnapshot.exists ? accountSnapshot.data() : {};

  await db.runTransaction(async (transaction) => {
    const existingMessage = await transaction.get(messageRef);
    if (existingMessage.exists) return;

    transaction.create(messageRef, {
      senderId: 'system',
      senderName: 'Lendy',
      senderRole: 'system',
      text,
      createdAt: FieldValue.serverTimestamp(),
    });
    transaction.set(
      chatRef,
      {
        userId: borrowerUid,
        userName: String(account.name || loan.borrower || 'Borrower').slice(0, 600),
        userEmail: String(account.email || '').slice(0, 254),
        lastMessage: text,
        lastMessageAt: FieldValue.serverTimestamp(),
        lastSenderId: 'system',
        lastSenderRole: 'system',
      },
      { merge: true },
    );
  });

  await notifyBorrower({
    borrowerUid,
    notificationId: `${loanId}_checked_out`,
    title: 'Item checked out',
    message: text,
    type: 'checkout',
    loanId,
    preferenceKey: 'requestUpdatesEnabled',
  });
}

async function postReservationCancelledMessage(loanId, loan) {
  const borrowerUid = loan.borrowerUid;
  if (typeof borrowerUid !== 'string' || !borrowerUid) return;

  const text = buildReservationCancelledMessage(loan);
  const chatRef = db.collection('chats').doc(borrowerUid);
  const messageRef = chatRef.collection('messages').doc(`reservation_cancelled_${loanId}`);

  await db.runTransaction(async (transaction) => {
    const existingMessage = await transaction.get(messageRef);
    if (!existingMessage.exists) {
      transaction.create(messageRef, {
        senderId: 'system',
        senderName: 'Lendy',
        senderRole: 'system',
        text,
        createdAt: FieldValue.serverTimestamp(),
      });
      transaction.set(
        chatRef,
        {
          userId: borrowerUid,
          userName: String(loan.borrower || 'Borrower').slice(0, 600),
          lastMessage: text,
          lastMessageAt: FieldValue.serverTimestamp(),
          lastSenderId: 'system',
          lastSenderRole: 'system',
        },
        { merge: true },
      );
    }
  });

  await notifyBorrower({
    borrowerUid,
    notificationId: `${loanId}_reservation_cancelled`,
    title: 'Reservation canceled',
    message: text,
    type: 'reservation_cancelled',
    loanId,
    preferenceKey: 'requestUpdatesEnabled',
  });
}

exports.notifyAdminChatReply = onDocumentCreated(
  { document: 'chats/{userId}/messages/{messageId}', region },
  async (event) => {
    const message = event.data?.data();
    if (!message || message.senderRole !== 'admin') return;

    await notifyBorrower({
      borrowerUid: event.params.userId,
      notificationId: `chat_${event.params.messageId}`,
      title: 'New admin reply',
      message: String(message.text || 'An admin replied to your chat.').slice(0, 300),
      type: 'admin_chat_reply',
      loanId: '',
      preferenceKey: 'pushNotificationsEnabled',
    });
  },
);

exports.notifyLoanStatus = onDocumentUpdated(
  { document: 'loans/{loanId}', region },
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after) return;

    if (
      before.status === 'approved' &&
      after.status === 'approved' &&
      before.checkedOutAt == null &&
      after.checkedOutAt != null
    ) {
      await postCheckoutSystemMessage(event.params.loanId, after);
    }

    if (
      before.status === 'approved' &&
      after.status === 'cancelled' &&
      before.checkedOutAt == null
    ) {
      await postReservationCancelledMessage(event.params.loanId, after);
      return;
    }

    if (
      ['approved', 'return_pending'].includes(before.status) &&
      after.status === 'returned'
    ) {
      await notifyBorrower({
        borrowerUid: after.borrowerUid,
        notificationId: `${event.params.loanId}_returned`,
        title: 'Item return confirmed',
        message: `${itemTitle(after)} has been marked as returned. Thank you.`,
        type: 'returned',
        loanId: event.params.loanId,
        preferenceKey: 'returnRemindersEnabled',
      });
      return;
    }

    if (
      before.status === 'return_pending' &&
      after.status === 'approved' &&
      after.returnVerificationStatus === 'rejected'
    ) {
      await notifyBorrower({
        borrowerUid: after.borrowerUid,
        notificationId: `${event.params.loanId}_return_rejected_${after.returnVerifiedAt || event.time}`,
        title: 'Return needs attention',
        message: after.returnRejectionReason
          ? `${itemTitle(after)} return was not approved: ${after.returnRejectionReason}`
          : `${itemTitle(after)} return was not approved. Please review and resubmit.`,
        type: 'return_rejected',
        loanId: event.params.loanId,
        preferenceKey: 'returnRemindersEnabled',
      });
      return;
    }

    if (before.status !== 'pending') return;
    if (after.status !== 'approved' && after.status !== 'rejected') return;

    const title =
      after.status === 'approved' ? 'Request approved' : 'Request rejected';
    const message =
      after.status === 'approved'
        ? `${itemTitle(after)} has been approved.`
        : `${itemTitle(after)} was not approved.`;

    await notifyBorrower({
      borrowerUid: after.borrowerUid,
      notificationId: `${event.params.loanId}_${after.status}`,
      title,
      message,
      type: after.status,
      loanId: event.params.loanId,
      preferenceKey: 'requestUpdatesEnabled',
    });
  },
);

exports.sendLoanReminders = onSchedule(
  {
    schedule: '*/5 * * * *',
    timeZone: 'Asia/Manila',
    region,
  },
  async () => {
    const now = new Date();
    const today = dateInManila(new Date());
    const tomorrowDate = new Date(`${today}T00:00:00.000Z`);
    tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
    const tomorrow = tomorrowDate.toISOString().slice(0, 10);
    const activeLoans = await db
      .collection('loans')
      .where('status', '==', 'approved')
      .get();

    await Promise.all(
      activeLoans.docs.map(async (document) => {
        const loan = document.data();
        if (typeof loan.end !== 'string') return;
        if (loan.durationType === 'hours') {
          const dueAt = hourlyDueTimestamp(loan.endAt);
          if (dueAt === null || now.getTime() < dueAt) return;

          await notifyBorrower({
            borrowerUid: loan.borrowerUid,
            notificationId: `${document.id}_due_now_${loan.endAt}`,
            title: 'Return due now',
            message: `${itemTitle(loan)} is due now. Please return it immediately.`,
            type: 'due_now',
            loanId: document.id,
            preferenceKey: 'returnRemindersEnabled',
          });
          return;
        }
        if (manilaHour(now) < 8) return;

        if (loan.end === tomorrow) {
          await notifyBorrower({
            borrowerUid: loan.borrowerUid,
            notificationId: `${document.id}_due_tomorrow_${tomorrow}`,
            title: 'Return due tomorrow',
            message: `${itemTitle(loan)} is due tomorrow. Please return it on time.`,
            type: 'due_reminder',
            loanId: document.id,
            preferenceKey: 'returnRemindersEnabled',
          });
        } else if (loan.end === today) {
          await notifyBorrower({
            borrowerUid: loan.borrowerUid,
            notificationId: `${document.id}_due_today_${today}`,
            title: 'Return due today',
            message: `${itemTitle(loan)} is due today. Please return it on time.`,
            type: 'due_today',
            loanId: document.id,
            preferenceKey: 'returnRemindersEnabled',
          });
        } else if (loan.end < today) {
          await notifyBorrower({
            borrowerUid: loan.borrowerUid,
            notificationId: `${document.id}_overdue_${today}`,
            title: 'Item overdue',
            message: `${itemTitle(loan)} was due ${loan.end} and is overdue. Please return it as soon as possible.`,
            type: 'overdue',
            loanId: document.id,
            preferenceKey: 'returnRemindersEnabled',
          });
        }
      }),
    );
  },
);
