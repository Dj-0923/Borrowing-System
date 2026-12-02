'use strict';

process.env.FIREBASE_AUTH_EMULATOR_HOST =
  process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST =
  process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';

const assert = require('node:assert/strict');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

const projectId = process.env.GCLOUD_PROJECT || 'borrowing-system-lendy';
const testEmail = 'borrower@example.test';
const loanId = `local-checkout-trigger-${Date.now()}`;

initializeApp({ projectId });

async function waitForSystemMessage(messageRef) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const snapshot = await messageRef.get();
    if (snapshot.exists) return snapshot.data();
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error('Checkout chat message was not created by the Functions emulator.');
}

async function waitForNotification(notificationRef) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const snapshot = await notificationRef.get();
    if (snapshot.exists && typeof snapshot.data().pushSent === 'boolean') {
      return snapshot.data();
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error('Checkout notification was not completed by the Functions emulator.');
}

async function verifyCheckoutTrigger() {
  const user = await getAuth().getUserByEmail(testEmail);
  const firestore = getFirestore();
  const loanRef = firestore.collection('loans').doc(loanId);
  const chatRef = firestore.collection('chats').doc(user.uid);
  const messageRef = firestore
    .collection('chats').doc(user.uid)
    .collection('messages')
    .doc(`checkout_${loanId}`);
  const notificationRef = firestore
    .collection('accounts')
    .doc(user.uid)
    .collection('notifications')
    .doc(`${loanId}_checked_out`);
  const chatBeforeTest = await chatRef.get();

  try {
    await loanRef.set({
      id: loanId,
      borrowerUid: user.uid,
      borrower: 'Local Test Borrower',
      equipmentId: 'EQ-LOCAL-CAMERA',
      name: 'Local Test Camera',
      status: 'approved',
      checkedOutAt: null,
    });
    await loanRef.update({
      checkedOutAt: Date.now(),
      updatedAt: Date.now(),
    });

    const message = await waitForSystemMessage(messageRef);
    assert.equal(message.senderRole, 'system');
    assert.match(
      message.text,
      /^The Local Test Camera was successfully checked out by Local Test Borrower on .+\.$/,
    );
    const chat = await chatRef.get();
    assert.equal(chat.data()?.lastSenderRole, 'system');
    assert.equal(chat.data()?.lastMessage, message.text);
    const notification = await waitForNotification(notificationRef);
    assert.equal(notification.type, 'checkout');
    assert.equal(notification.isRead, false);
    assert.equal(notification.message, message.text);
    console.log('Checkout trigger created the system message and notification.');
  } finally {
    await Promise.all([
      loanRef.delete(),
      messageRef.delete(),
      notificationRef.delete(),
    ]);
    if (chatBeforeTest.exists) {
      await chatRef.set(chatBeforeTest.data());
    } else {
      await chatRef.delete();
    }
  }
}

verifyCheckoutTrigger().catch((error) => {
  console.error('Checkout emulator verification failed:', error);
  process.exitCode = 1;
});
