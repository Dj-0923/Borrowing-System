(function () {
  'use strict';

  var fsApp = firebase.initializeApp(window.LENDY_FIREBASE_CONFIG);
  var auth = fsApp.auth();
  auth.onAuthStateChanged(function (user) {
    if (!user) {
      location.replace('login.html');
      return;
    }
    startDashboard(user);
  }, function (err) {
    document.getElementById('app').textContent =
      err.message || 'Could not verify your sign-in.';
  });
  function startDashboard(currentUser) {

  /* ---------- helpers ---------- */
  var $ = function (s) { return document.querySelector(s); };
  var app = $('#app');
  var DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var DAY_LONG = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MON_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var CATEGORIES = { Computers: 'laptop', Cameras: 'camera', Tablets: 'tablet', Displays: 'projector', Robotics: 'cpu', Audio: 'headphones', Other: 'box' };
  var TAG_PREFIX = { Computers: 'LT', Cameras: 'CM', Tablets: 'TB', Displays: 'PJ', Robotics: 'RB', Audio: 'AU', Other: 'OT' };
  function equipmentTag(item) {
    var tag = String(item && item.tag || '').trim();
    if (tag && tag.length <= 16 && tag !== String(item.id || '')) return tag;
    var id = String(item && item.id || '');
    if (!id) return 'Tag not set';
    return (TAG_PREFIX[item.category] || 'OT') + '-' + id.slice(0, 4).toUpperCase();
  }

  var pad = function (n) { return String(n).padStart(2, '0'); };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var parse = function (s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  var today = function () { return iso(new Date()); };
  var addDays = function (s, n) { var d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  var diffDays = function (a, b) { return Math.round((parse(a) - parse(b)) / 86400000); };
  var fmt = function (s) {
    var d = parse(s);
    var base = MON[d.getMonth()] + ' ' + d.getDate();
    return d.getFullYear() === new Date().getFullYear() ? base : base + ', ' + d.getFullYear();
  };
  var fmtTime = function (s) {
    var d = new Date(s);
    if (!s || isNaN(d.getTime())) return '';
    var hour = d.getHours();
    return (hour % 12 || 12) + ':' + pad(d.getMinutes()) + (hour < 12 ? ' AM' : ' PM');
  };
  var loanPeriod = function (loan) {
    if (loan.durationType === 'hours' && loan.startAt && loan.endAt) {
      return fmt(loan.start) + ' · ' + fmtTime(loan.startAt) + ' – ' + fmtTime(loan.endAt);
    }
    return fmt(loan.start) + ' → ' + fmt(loan.end) + ' · ' +
      plural(diffDays(loan.end, loan.start) + 1, 'day');
  };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var plural = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };
  var initials = function (name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'A';
    return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
  };
  function userAvatar(account, sizeClass, textClass) {
    var image = typeof account.profileImage === 'string' &&
      /^data:image\/(?:jpeg|png|webp);base64,/i.test(account.profileImage);
    return image
      ? '<img src="' + esc(account.profileImage) + '" alt="" class="' + sizeClass + ' rounded-full object-cover shrink-0">'
      : '<span class="' + sizeClass + ' rounded-full flex items-center justify-center text-white font-display font-bold ' + textClass + ' shrink-0" style="background:var(--btn-bg)">' +
        esc(initials(account.name)) + '</span>';
  }

  /* ---------- icons ---------- */
  var ICONS = {
    walkin: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    filecheck: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>',
    archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
    scroll: '<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    menu: '<path d="M4 12h16"/><path d="M4 6h16"/><path d="M4 18h16"/>',
    laptop: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    tablet: '<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
    projector: '<path d="M5 7 3 5"/><path d="M9 6V3"/><path d="m13 7 2-2"/><circle cx="9" cy="13" r="3"/><path d="M11.83 12H20a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h2.17"/><path d="M16 16h2"/>',
    cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
    headphones: '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
    box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    bot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    undo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    messages: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3z"/><path d="M14 21h3"/><path d="M21 14v3"/><path d="M21 21h.01"/>',
    pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V5l8-3 8 3Z"/><path d="m9 12 2 2 4-4"/>',
    userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6"/><path d="M22 11h-6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    chevronleft: '<path d="m15 18-6-6 6-6"/>',
    chevronsupdown: '<path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/>',
    key: '<path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>'
  };
  var icon = function (name, cls) {
    return '<svg class="' + (cls || 'w-5 h-5') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.box) + '</svg>';
  };
  var catIcon = function (cat) { return CATEGORIES[cat] || 'box'; };

  /* ---------- firebase (shared, real-time database) ---------- */
  var fsdb = firebase.firestore();
  var equipmentCol = fsdb.collection('equipment');
  var loansCol = fsdb.collection('loans');
  var metaCol = fsdb.collection('meta');
  var requestsCol = fsdb.collection('accountRequests');
  var accountsCol = fsdb.collection('accounts');
  var walkInsCol = fsdb.collection('walkIns');
  var chatsCol = fsdb.collection('chats');
  var publicAdminProfileDoc = fsdb.collection('publicProfiles').doc('admin');

  var profileDoc = metaCol.doc(currentUser.uid);
  var adminNotificationsCol = profileDoc.collection('adminNotifications');
  var chatReadsCol = profileDoc.collection('chatReads');
  var db = { equipment: [], loans: [], profile: null, accountRequests: [], accounts: [], chats: [], walkIns: [] };
  var walkInsError = null;
  var notificationMeta = Object.create(null);
  var chatReadMeta = Object.create(null);
  var pendingNotificationMeta = Object.create(null);
  var failedNotificationMeta = Object.create(null);
  var loaded = { equipment: false, loans: false, profile: false, accountRequests: false, accounts: false };
  var syncError = null;
  var chatListError = null;
  var chatReadError = null;
  var notificationMetaError = null;
  var notificationMetaLoaded = false;
  var rejectedCleanupInFlight = new Set();
  var chatReadsInFlight = new Set();
  var chatMessagesUnsubscribe = null;

  function isChatUnread(chat) {
    if (!chat || !['user', 'system'].includes(chat.lastSenderRole) ||
        !chat.lastMessageAt || typeof chat.lastMessageAt.toMillis !== 'function') return false;
    var metadata = chatReadMeta[chat.id];
    var readAt = metadata && metadata.readAt &&
      typeof metadata.readAt.toMillis === 'function' ? metadata.readAt.toMillis() : 0;
    return chat.lastMessageAt.toMillis() > readAt;
  }
  function unreadChatCount() {
    return db.chats.filter(isChatUnread).length;
  }
  function markChatRead(id) {
    var chat = db.chats.find(function (item) { return item.id === id; });
    if (!isChatUnread(chat) || chatReadsInFlight.has(id)) return;
    chatReadsInFlight.add(id);
    chatReadsCol.doc(id).set({
      readAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () {
      chatReadsInFlight.delete(id);
    }).catch(function (err) {
      chatReadsInFlight.delete(id);
      fail('Could not mark the conversation as read')(err);
    });
  }
  function deleteConversation(id) {
    var chatRef = chatsCol.doc(id);
    var messagesRef = chatRef.collection('messages');
    function deleteNextBatch() {
      return messagesRef.limit(450).get().then(function (snapshot) {
        if (snapshot.empty) return;
        var batch = fsdb.batch();
        snapshot.docs.forEach(function (message) { batch.delete(message.ref); });
        return batch.commit().then(deleteNextBatch);
      });
    }
    return deleteNextBatch()
      .then(function () {
        return Promise.all([
          chatRef.delete(),
          chatReadsCol.doc(id).delete()
        ]);
      })
      .then(function () {
        if (state.chatUserId === id) {
          if (chatMessagesUnsubscribe) chatMessagesUnsubscribe();
          chatMessagesUnsubscribe = null;
          state.chatUserId = null;
          state.chatMessages = [];
          state.chatDraft = '';
        }
        toast('Conversation deleted.');
        render();
      })
      .catch(fail('Could not delete the conversation'));
  }
  function requestConversationDeletion(id) {
    var account = db.accounts.find(function (item) { return item.id === id; });
    if (!account) {
      toast('Could not delete the conversation: user is no longer available.', 'bad');
      return;
    }
    pendingConfirm = function () { deleteConversation(id); };
    openModal({
      type: 'confirm',
      title: 'Delete conversation with ' + (account.name || 'this user') + '?',
      body: 'This permanently deletes all messages in this conversation. The user account and borrowing history will not be affected.',
      label: 'Delete conversation',
      danger: true
    });
  }

  function allLoaded() { return loaded.equipment && loaded.loans && loaded.profile && loaded.accountRequests && loaded.accounts; }

  function watch(col, key) {
    col.onSnapshot(function (snap) {
      db[key] = snap.docs.map(function (d) {
        return Object.assign({}, d.data(), { id: d.id });
      });
      loaded[key] = true; syncError = null;
      if (key === 'accountRequests') cleanupLegacyRejectedRequests();
      syncAdminNotifications();
      if (allLoaded()) render();
    }, function (err) {
      syncError = err; render();
    });
  }
  watch(equipmentCol, 'equipment');
  watch(loansCol, 'loans');
  watch(requestsCol, 'accountRequests');
  watch(accountsCol, 'accounts');
  /* Saved walk-in borrowers. Own listener so a missing Firestore rule never blocks the whole console. */
  walkInsCol.onSnapshot(function (snap) {
    db.walkIns = snap.docs.map(function (d) { return Object.assign({}, d.data(), { id: d.id }); });
    walkInsError = null;
    if (allLoaded()) render();
  }, function (err) {
    walkInsError = err;
    if (allLoaded()) render();
  });
  chatsCol.onSnapshot(function (snap) {
    db.chats = snap.docs.map(function (d) {
      return Object.assign({}, d.data(), { id: d.id });
    });
    chatListError = null;
    if (state.view === 'messages' && state.chatUserId) markChatRead(state.chatUserId);
    if (allLoaded()) render();
  }, function (err) {
    chatListError = err;
    if (allLoaded()) render();
  });
  adminNotificationsCol.onSnapshot(function (snap) {
    notificationMeta = Object.create(null);
    snap.docs.forEach(function (doc) {
      notificationMeta[doc.id] = doc.data();
      delete pendingNotificationMeta[doc.id];
    });
    notificationMetaLoaded = true;
    notificationMetaError = null;
    syncAdminNotifications();
    if (allLoaded()) render();
  }, function (err) {
    notificationMetaLoaded = true;
    notificationMetaError = err;
    if (allLoaded()) render();
  });
  chatReadsCol.onSnapshot(function (snap) {
    chatReadMeta = Object.create(null);
    snap.docs.forEach(function (doc) {
      chatReadMeta[doc.id] = doc.data();
    });
    chatReadError = null;
    if (allLoaded()) render();
  }, function (err) {
    chatReadError = err;
    if (allLoaded()) render();
  });

  function defaultProfile() {
    var createdAt = currentUser.metadata && currentUser.metadata.creationTime
      ? new Date(currentUser.metadata.creationTime)
      : null;
    return {
      name: currentUser.displayName || currentUser.email || 'Administrator',
      role: 'Administrator',
      email: currentUser.email || '',
      memberSince: createdAt ? MON[createdAt.getMonth()] + ' ' + createdAt.getFullYear() : '—',
      photo: currentUser.photoURL || null
    };
  }
  function profileData() {
    var saved = db.profile || {};
    var fallback = defaultProfile();
    return {
      name: saved.name || fallback.name,
      role: fallback.role,
      email: fallback.email,
      memberSince: fallback.memberSince,
      photo: saved.photo || fallback.photo
    };
  }
  profileDoc.onSnapshot(function (doc) {
    db.profile = doc.exists ? doc.data() : null;
    loaded.profile = true; syncError = null;
    var publicProfile = profileData();
    publicAdminProfileDoc.set({
      name: publicProfile.name,
      photo: publicProfile.photo || null
    }, { merge: true }).catch(fail('Could not publish admin profile to mobile'));
    syncAdminNotifications();
    if (allLoaded()) render();
  }, function (err) { syncError = err; render(); });

  /* ---------- derived state ---------- */
  var eqById = function (id) { return db.equipment.find(function (e) { return e.id === id; }); };
  var activeLoanFor = function (id) { return db.loans.find(function (l) { return l.equipmentId === id && (l.status === 'approved' || l.status === 'return_pending'); }); };
  var itemStatus = function (e) {
    if (e.maintenance) return 'maintenance';
    var loan = activeLoanFor(e.id);
    if (!loan) return 'available';
    if (loan.status === 'return_pending') return 'borrowed';
    if (loan.status === 'approved' && loan.checkedOutAt != null) return 'borrowed';
    return 'reserved';
  };
  var loanStatus = function (l) {
    var checkedOut = l.status === 'approved' && l.checkedOutAt != null;
    return (checkedOut || l.status === 'return_pending') && l.end < today()
      ? 'overdue'
      : checkedOut ? 'borrowed' : l.status;
  };
  var isCheckout = function (l) {
    return (l.status === 'approved' && l.checkedOutAt != null) ||
      l.status === 'return_pending' ||
      l.status === 'returned';
  };
  var pendingRequests = function () { return db.accountRequests.filter(function (r) { return r.status === 'pending'; }); };
  var MAX_REQUEST_GROUP_SIZE = 500;
  function loanRequestMembers(loan) {
    if (!loan || !loan.requestGroupId) return loan ? [loan] : [];
    return db.loans.filter(function (item) {
      return item.requestGroupId === loan.requestGroupId &&
        item.borrowerUid === loan.borrowerUid;
    }).sort(function (a, b) {
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }
  function pendingLoanGroups() {
    var seen = Object.create(null);
    var groups = [];
    db.loans.filter(function (loan) { return loan.status === 'pending'; })
      .sort(function (a, b) { return String(a.start || '').localeCompare(String(b.start || '')); })
      .forEach(function (loan) {
        var key = loan.requestGroupId
          ? String(loan.borrowerUid || '') + ':' + loan.requestGroupId
          : 'loan:' + loan.id;
        if (seen[key]) return;
        seen[key] = true;
        groups.push(loanRequestMembers(loan));
      });
    return groups;
  }
  function borrowerName(loan) {
    var account = loan.borrowerUid && db.accounts.find(function (a) {
      return a.id === loan.borrowerUid;
    });
    return account && account.name ? account.name : loan.borrower || '';
  }
  /* Prefer the account link on mobile loans; keep name matching for older
     admin-created loans that predate borrowerUid. */
  var normName = function (s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ' '); };
  function equipmentCategories() {
    var seen = Object.create(null);
    return Object.keys(CATEGORIES).concat(db.equipment.map(function (item) {
      return String(item.category || '').trim();
    })).filter(function (category) {
      var key = normName(category);
      if (!key || key === 'other' || seen[key]) return false;
      seen[key] = true;
      return true;
    }).concat(['Other']);
  }
  function loansFor(account) {
    var n = normName(account.name);
    return db.loans.filter(function (l) {
      return l.borrowerUid
        ? l.borrowerUid === account.id
        : normName(l.borrower) === n;
    })
      .sort(function (a, b) { return b.updatedAt - a.updatedAt; });
  }
  function userStatus(account) {
    if (account.status === 'revoked') return 'disabled';
    var mine = loansFor(account);
    if (mine.some(function (l) { return loanStatus(l) === 'overdue'; })) return 'overdue';
    if (mine.some(function (l) { return (l.status === 'approved' && l.checkedOutAt != null) || l.status === 'return_pending'; })) return 'borrowing';
    return 'active';
  }
  function userSummary(account) {
    var mine = loansFor(account);
    return {
      loans: mine,
      itemsOut: mine.filter(function (l) { return (l.status === 'approved' && l.checkedOutAt != null) || l.status === 'return_pending'; }).length,
      totalBorrowed: mine.filter(isCheckout).length,
      overdue: mine.filter(function (l) { return loanStatus(l) === 'overdue'; }).length,
      returned: mine.filter(function (l) { return l.status === 'returned'; }).length,
      currentBorrowed: mine.filter(function (l) { return (l.status === 'approved' && l.checkedOutAt != null) || l.status === 'return_pending'; }).length
    };
  }

  function stats() {
    var s = { total: db.equipment.length, available: 0, reserved: 0, borrowed: 0, maintenance: 0, out: 0, pending: 0, returnPending: 0, overdue: 0 };
    db.equipment.forEach(function (e) { s[itemStatus(e)]++; });
    db.loans.forEach(function (l) {
      if ((l.status === 'approved' && l.checkedOutAt != null) || l.status === 'return_pending') s.out++;
      if (l.status === 'return_pending') s.returnPending++;
      if (loanStatus(l) === 'overdue') s.overdue++;
    });
    s.pending = pendingLoanGroups().length;
    return s;
  }

  function chartData(mode) {
    var t = today(), out = [], i;
    var live = db.loans.filter(isCheckout);
    if (mode === 'day') {
      for (i = 6; i >= 0; i--) {
        var d = addDays(t, -i);
        out.push({
          label: DAY[parse(d).getDay()], sub: fmt(d), isNow: i === 0,
          count: live.filter(function (l) { return l.start === d; }).length
        });
      }
    } else {
      var now = new Date();
      for (i = 11; i >= 0; i--) {
        var m = new Date(now.getFullYear(), now.getMonth() - i, 1);
        var key = m.getFullYear() + '-' + pad(m.getMonth() + 1);
        out.push({
          label: MON[m.getMonth()], sub: MON[m.getMonth()] + ' ' + m.getFullYear(), isNow: i === 0,
          count: live.filter(function (l) { return l.start.indexOf(key) === 0; }).length
        });
      }
    }
    return out;
  }

  function buildNotifications() {
    var t = today(), out = [];
    db.loans.forEach(function (l) {
      var st = loanStatus(l);
      if (typeof l.checkedOutAt === 'number') {
        var isWalkIn = !l.borrowerUid;
        out.push({
          id: 'loan-checked-out-' + l.id + '-' + l.checkedOutAt,
          sev: 1,
          tone: 'ok',
          icon: 'check',
          title: (isWalkIn ? 'Walk-in: ' : '') + l.name + ' was checked out',
          body: borrowerName(l) + ' checked it out ' +
            new Date(l.checkedOutAt).toLocaleString() + '.',
          action: isWalkIn ? null : {
            label: 'View messages',
            act: 'nav',
            view: 'messages',
            chatUserId: l.borrowerUid
          }
        });
      }
      if (st === 'return_pending') {
        out.push({ id: 'loan-return-pending-' + l.id, sev: 0, tone: 'warn', icon: 'inbox', title: l.name + ' is waiting for return verification',
          body: borrowerName(l) + ' reported returning it.', action: { label: 'Review', act: 'nav', view: 'return-verification' } });
      } else if (st === 'overdue') {
        var n = diffDays(t, l.end);
        out.push({ id: 'loan-overdue-' + l.id + '-' + l.end, sev: 0, tone: 'bad', icon: 'alert', title: l.name + ' is ' + plural(n, 'day') + ' overdue',
          body: borrowerName(l) + ' was due back ' + fmt(l.end) + '.', action: { label: 'View overdue', act: 'nav', view: 'history', filter: 'overdue' } });
      } else if (st === 'approved') {
        var d = diffDays(l.end, t);
        if (d === 0 || d === 1) {
          out.push({ id: 'loan-due-' + l.id + '-' + l.end, sev: 1, tone: 'warn', icon: 'clock', title: l.name + ' is due ' + (d === 0 ? 'today' : 'tomorrow'),
            body: borrowerName(l) + ' returns it ' + fmt(l.end) + '.', action: { label: 'Mark returned', act: 'return', id: l.id } });
        }
      } else if (st === 'pending') {
        out.push({ id: 'loan-pending-' + l.id, sev: 1, tone: 'warn', icon: 'filecheck', title: borrowerName(l) + ' requested ' + l.name,
          body: loanPeriod(l), action: { label: 'Review', act: 'nav', view: 'approvals' } });
      } else if (st === 'returned' && l.returnedOn && diffDays(t, l.returnedOn) <= 2) {
        out.push({ id: 'loan-returned-' + l.id + '-' + l.returnedOn, sev: 3, tone: 'ok', icon: 'check', title: l.name + ' was returned',
          body: borrowerName(l) + ' returned it ' + fmt(l.returnedOn) + '.' });
      }
    });
    db.equipment.filter(function (e) { return e.maintenance; }).forEach(function (e) {
      out.push({ id: 'equipment-maintenance-' + e.id, sev: 2, tone: 'bad', icon: 'wrench', title: e.name + ' is in maintenance',
        body: 'Unavailable for borrowing until it is back in service.', action: { label: 'Back in service', act: 'maintenance-off', id: e.id } });
    });
    pendingRequests().forEach(function (r) {
      out.push({ id: 'account-request-' + r.id, sev: 1, tone: 'warn', icon: 'userplus', title: r.name + ' wants an account',
        body: r.email, action: { label: 'Review', act: 'nav', view: 'requests' } });
    });
    out.forEach(function (notification) {
      var metadata = notificationMeta[notification.id];
      notification.read = Boolean(metadata && metadata.read);
      notification.receivedAt = metadata && metadata.receivedAt;
    });
    return out.sort(function (a, b) {
      var aReceived = a.receivedAt && typeof a.receivedAt.toMillis === 'function'
        ? a.receivedAt.toMillis() : 0;
      var bReceived = b.receivedAt && typeof b.receivedAt.toMillis === 'function'
        ? b.receivedAt.toMillis() : 0;
      return bReceived - aReceived || a.sev - b.sev;
    });
  }

  function syncAdminNotifications() {
    if (!notificationMetaLoaded || notificationMetaError || !allLoaded()) return;
    buildNotifications().forEach(function (notification) {
      if (notificationMeta[notification.id] || pendingNotificationMeta[notification.id] ||
          failedNotificationMeta[notification.id]) return;
      pendingNotificationMeta[notification.id] = true;
      var notificationRef = adminNotificationsCol.doc(notification.id);
      fsdb.runTransaction(function (transaction) {
        return transaction.get(notificationRef).then(function (doc) {
          if (!doc.exists) {
            transaction.set(notificationRef, {
              read: false,
              receivedAt: firebase.firestore.FieldValue.serverTimestamp()
            });
          }
        });
      }).then(function () {
        delete pendingNotificationMeta[notification.id];
      }).catch(function (err) {
        delete pendingNotificationMeta[notification.id];
        failedNotificationMeta[notification.id] = true;
        notificationMetaError = err;
        if (allLoaded()) render();
      });
    });
  }

  function markAdminNotificationsRead() {
    if (!notificationMetaLoaded || notificationMetaError || !allLoaded()) return;
    var unread = buildNotifications().filter(function (notification) {
      return !notification.read && notificationMeta[notification.id];
    });
    if (!unread.length) return;

    var batch = fsdb.batch();
    unread.forEach(function (notification) {
      batch.update(adminNotificationsCol.doc(notification.id), { read: true });
      notificationMeta[notification.id].read = true;
    });
    batch.commit().then(function () {
      render();
    }).catch(function (err) {
      notificationMetaError = err;
      unread.forEach(function (notification) {
        notificationMeta[notification.id].read = false;
      });
      render();
    });
  }

  function notificationReceivedTime(timestamp) {
    if (!timestamp || typeof timestamp.toDate !== 'function') {
      return 'Received date unavailable';
    }
    var receivedAt = timestamp.toDate();
    var date = receivedAt.toLocaleDateString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
    var time = receivedAt.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit'
    });
    return 'Received ' + date + ' at ' + time;
  }

  /* ---------- ui state ---------- */
  var state = {
    view: 'dashboard', lastView: null, lastChartKey: null, chartMode: 'day', chartAnimation: false, sidebarOpen: false, modal: null,
    filter: { inventory: 'all', inventoryCategory: 'all', history: 'all', usersRole: 'all', usersCourse: 'all' }, q: { inventory: '', history: '', users: '', messages: '', walkins: '' },
    walkInsSort: 'name-asc', chatUserId: null, chatMessages: [], chatError: null, chatDraft: ''
  };
  var activeEquipmentCrop = null;
  var pendingConfirm = null;

  /* ---------- shared template pieces ---------- */
  var LABEL = { approved: 'Approved', overdue: 'Overdue', pending: 'Pending', return_pending: 'Return verification', returned: 'Returned', rejected: 'Rejected', cancelled: 'Cancelled',
    available: 'Available', reserved: 'Reserve', borrowed: 'Borrowed', maintenance: 'Maintenance', active: 'Active', revoked: 'Revoked',
    disabled: 'Disabled', borrowing: 'Borrowing' };
  var pillIcon = function (st) {
    var name = 'clock';
    if (['approved', 'available', 'active', 'returned', 'reserved'].indexOf(st) !== -1) name = 'check';
    else if (['borrowed', 'borrowing'].indexOf(st) !== -1) name = 'shield';
    else if (['overdue', 'maintenance', 'rejected', 'revoked', 'disabled'].indexOf(st) !== -1) name = 'alert';
    else if (st === 'return_pending') name = 'undo';
    return '<span class="pill-icon">' + icon(name, 'w-2.5 h-2.5') + '</span>';
  };
  var pill = function (st) {
    var knownStatus = Object.prototype.hasOwnProperty.call(LABEL, st);
    var statusClass = knownStatus ? st : 'unknown';
    var label = knownStatus ? LABEL[st] : 'Unknown status';
    return '<span class="pill pill-' + statusClass + '">' + pillIcon(st) + label + '</span>';
  };

  function pageHeader(title, sub, actions) {
    return '<div class="flex flex-wrap items-end justify-between gap-4">' +
      '<div><h1 class="font-display font-extrabold text-[2rem] sm:text-[2.35rem] xl:text-[2.9rem] leading-none tracking-tight">' + title + '</h1>' +
      '<p class="mt-3 text-sm xl:text-base text-muted">' + sub + '</p></div>' +
      (actions ? '<div class="flex flex-wrap gap-2">' + actions + '</div>' : '') + '</div>';
  }
  function sectionHead(title, note) {
    return '<div class="flex flex-wrap items-baseline justify-between gap-2 mb-3">' +
      '<h2 class="font-display font-bold text-xl xl:text-2xl">' + title + '</h2>' +
      (note ? '<p class="text-xs text-muted">' + note + '</p>' : '') + '</div>';
  }
  function emptyState(ic, title, body, action) {
    return '<div class="rounded-2xl border border-dashed border-line bg-card px-6 py-10 text-center">' +
      '<div class="mx-auto w-12 h-12 rounded-full bg-tint text-brand flex items-center justify-center">' + icon(ic, 'w-6 h-6') + '</div>' +
      '<p class="mt-4 font-semibold">' + title + '</p>' +
      '<p class="mt-1 text-sm text-muted max-w-sm mx-auto">' + body + '</p>' +
      (action ? '<div class="mt-5">' + action + '</div>' : '') + '</div>';
  }
  function chip(label, count, active, action, value) {
    return '<button data-action="' + action + '" data-value="' + value + '" aria-pressed="' + active + '" class="chip ' + (active ? 'chip-on' : '') + '">' +
      label + '<span class="chip-n">' + count + '</span></button>';
  }
  function searchBox(key, placeholder) {
    return '<div class="relative flex-1 min-w-[200px] max-w-sm"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none">' + icon('search', 'w-4 h-4') + '</span>' +
      '<input id="search-' + key + '" data-search="' + key + '" type="search" value="' + esc(state.q[key]) + '" placeholder="' + placeholder + '" class="field" style="padding-left:2.2rem" autocomplete="off"></div>';
  }
  var mediaTile = function (e, size) {
    var s = size || 'w-10 h-10';
    if (e && e.image) return '<span class="shrink-0 ' + s + ' rounded-xl overflow-hidden bg-tint"><img src="' + e.image + '" alt="" class="w-full h-full object-cover"></span>';
    return '<span class="shrink-0 ' + s + ' rounded-xl bg-tint text-brand flex items-center justify-center">' + icon(catIcon(e && e.category), 'w-5 h-5') + '</span>';
  };

  /* ---------- shell ---------- */
  function sidebar() {
    var s = stats();
    var p = db.profile || defaultProfile();
    var attention = buildNotifications().filter(function (n) { return !n.read; }).length;
    var items = [
      ['dashboard', 'Dashboard', 'chart', 0],
      ['approvals', 'Approval queue', 'filecheck', s.pending],
      ['return-verification', 'Return verification', 'inbox', s.returnPending],
      ['requests', 'Account Request', 'userplus', pendingRequests().length],
      ['inventory', 'Inventory', 'archive', 0],
      ['users', 'Users', 'users', 0],
      ['walkins', 'Walk-ins', 'walkin', 0],
      ['messages', 'Messages', 'messages', unreadChatCount()],
      ['history', 'Borrowing history', 'scroll', 0],
      ['notifications', 'Notifications', 'bell', attention]
    ];
    return '<aside class="fixed inset-y-0 left-0 z-40 w-[266px] flex flex-col text-white transition-transform duration-200 ' +
      (state.sidebarOpen ? 'translate-x-0' : '-translate-x-full') + ' lg:translate-x-0" ' +
      'style="background:linear-gradient(180deg,var(--side-from),var(--side-to));padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)" aria-label="Main">' +
      '<div class="px-6 pt-8 pb-6">' +
      '<div class="px-3 flex items-center gap-3">' + logo() +
      '<span class="font-display font-bold text-[1.8rem] tracking-tight">Lendy</span></div>' +
      '<div class="mt-6"></div></div>' +
      '<nav class="px-5 flex flex-col gap-1.5">' +
      items.map(function (it) {
        return '<button data-action="nav" data-view="' + it[0] + '" class="nav-item" ' + (state.view === it[0] ? 'aria-current="page"' : '') + '>' +
          icon(it[2], 'w-5 h-5 shrink-0') + '<span>' + it[1] + '</span>' +
          (it[3] > 0 ? '<span class="ml-auto min-w-[1.25rem] h-5 px-1.5 rounded-full bg-amber-400 text-emerald-950 text-[11px] font-bold flex items-center justify-center tnum">' + it[3] + '</span>' : '') +
          '</button>';
      }).join('') + '</nav>' +
      '<div class="mt-auto px-5 pb-6">' +
      '<button data-action="nav" data-view="profile" class="w-full flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-left transition ' +
      (state.view === 'profile' ? 'ring-2 ring-inset ring-white/60' : 'hover:bg-white/10') + '" style="background:rgba(255,255,255,.16)">' +
      (p.photo
        ? '<span class="w-8 h-8 rounded-full overflow-hidden shrink-0"><img src="' + p.photo + '" alt="" class="w-full h-full object-cover"></span>'
        : '<span class="w-8 h-8 rounded-full bg-white/90 text-emerald-900 font-bold text-xs flex items-center justify-center shrink-0">' + esc(initials(p.name)) + '</span>') +
      '<div class="min-w-0 flex-1"><p class="text-xs font-semibold leading-tight truncate">' + esc(p.name) + '</p><p class="text-[10px] text-white/75 leading-tight mt-0.5">Admin</p></div>' +
      icon('chevronsupdown', 'w-3.5 h-3.5 shrink-0 text-white/75') + '</button></div></aside>';
  }
  function logo() {
  return '<span class="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm">' +
    '<img src="Lendy.png" alt="Lendy" class="w-7 h-7 object-contain">' +
    '</span>';
}
  function mobileBar() {
    return '<header class="lg:hidden sticky z-30 flex items-center gap-3 px-4 h-14 bg-cream border-b border-line" style="top:env(safe-area-inset-top,0px)">' +
      '<button data-action="toggle-sidebar" class="w-9 h-9 -ml-1 rounded-lg flex items-center justify-center hover:bg-tint" aria-label="Open menu">' + icon('menu', 'w-5 h-5') + '</button>' +
      '<span class="font-display font-bold text-lg text-brand-deep">Lendy</span></header>';
  }

  /* ---------- views ---------- */
  function viewDashboard() {
    var s = stats();
    var recent = db.loans.slice().sort(function (a, b) { return b.updatedAt - a.updatedAt; }).slice(0, 5);
    var cards = [
      ['Total equipment', s.total, 'inventory', '', false],
      ['Currently borrowed', s.out, 'history', 'active', false],
      ['Pending requests', s.pending, 'approvals', '', false],
      ['Overdue returns', s.overdue, 'history', 'overdue', s.overdue > 0]
    ];
    var showcase = db.equipment.slice().sort(function (a, b) {
      var order = { available: 0, borrowed: 1, maintenance: 2 };
      return order[itemStatus(a)] - order[itemStatus(b)];
    }).slice(0, 4);

    return pageHeader('Dashboard', 'A snapshot of equipment activity across campus.') +
      '<div class="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">' +
      cards.map(function (c) {
        return '<button data-action="nav" data-view="' + c[2] + '" data-filter="' + c[3] + '" class="text-left rounded-2xl bg-card border border-line shadow-soft px-5 py-5 xl:px-7 xl:py-7 transition hover:-translate-y-0.5">' +
          '<span class="block font-display font-medium text-[2.5rem] xl:text-[3.4rem] leading-none tnum ' + (c[4] ? 't-bad' : 'text-brand-deep') + '">' + c[1] + '</span>' +
          '<span class="block mt-2.5 text-sm xl:text-base text-muted">' + c[0] + '</span></button>';
      }).join('') + '</div>' +

      '<div class="mt-6 grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">' + borrowChart() + inventoryStatus(s) + '</div>' +

      '<section class="mt-10">' + sectionHead('Recent activity', 'Latest borrows and returns') +
      (recent.length ? activityTable(recent) :
        emptyState('inbox', 'No activity yet', 'Borrows, returns and requests will show up here as they happen.',
          db.equipment.length ? '<button class="btn btn-primary" data-action="open-request">' + icon('plus', 'w-4 h-4') + 'New request</button>' : '<button class="btn btn-primary" data-action="open-add">' + icon('plus', 'w-4 h-4') + 'Add equipment</button>')) +
      '</section>' +

      '<section class="mt-10">' + sectionHead('Items', 'Some cards students and faculty see when they browse') +
      (showcase.length ? '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">' + showcase.map(itemCard).join('') + '</div>' +
        (db.equipment.length > 4 ? '<div class="mt-4"><button class="btn btn-ghost" data-action="nav" data-view="inventory">See all ' + db.equipment.length + ' items</button></div>' : '')
        : emptyState('box', 'No equipment yet', 'Add your first item and it will appear here for borrowers to browse.',
          '<button class="btn btn-primary" data-action="open-add">' + icon('plus', 'w-4 h-4') + 'Add equipment</button>')) +
      '</section>';
  }

  function borrowChart() {
    var data = chartData(state.chartMode);
    var max = Math.max(1, Math.max.apply(null, data.map(function (d) { return d.count; })));
    var total = data.reduce(function (a, d) { return a + d.count; }, 0);
    var tog = function (m, label) {
      var on = state.chartMode === m;
      return '<button data-action="chart-mode" data-mode="' + m + '" aria-pressed="' + on + '" class="chart-period-option relative z-10 px-3 py-1 rounded-full text-[11px] font-semibold ' +
        (on ? 'text-white' : 'text-ink') + '">' + label + '</button>';
    };
    return '<div class="rounded-2xl border border-line bg-card shadow-soft p-5">' +
      '<div class="flex items-start justify-between gap-3"><div>' +
      '<h3 class="text-[13px] font-bold text-brand-deep">Borrow activity</h3>' +
      '<p class="text-[11px] text-muted mt-0.5">Items checked out, by period · ' + plural(total, 'checkout') + (state.chartMode === 'day' ? ' in the last 7 days' : ' in the last 12 months') + '</p></div>' +
      '<div class="chart-period-toggle inline-flex rounded-full border border-muted p-0.5 shrink-0" data-mode="' + state.chartMode + '" role="group" aria-label="Chart period">' + tog('day', 'Day') + tog('month', 'Month') + '</div></div>' +
      '<div class="plot mt-5 flex items-end gap-1.5 sm:gap-3 xl:gap-5 h-[190px] xl:h-[250px]">' +
      data.map(function (d, index) {
        var h = d.count === 0 ? '3px' : 'max(8px,calc(var(--plot-h) * ' + (d.count / max).toFixed(3) + '))';
        return '<div class="group flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1.5" title="' + esc(d.sub) + ': ' + plural(d.count, 'checkout') + '">' +
          '<span class="text-[11px] font-semibold text-brand-deep tnum ' + (d.count ? (state.chartAnimation ? 'bar-count-after-rise' : '') : 'opacity-0') + ' group-hover:opacity-100 transition-opacity" style="--bar-index:' + index + '">' + d.count + '</span>' +
          '<div class="w-full max-w-[36px] xl:max-w-[60px] rounded-t-md bar ' + (d.count === 0 ? 'bar-zero' : '') + (state.chartAnimation ? ' bar-rise' : '') + '" style="height:' + h + ';--bar-index:' + index + '"></div>' +
          '<span class="text-[10px] sm:text-[11px] ' + (d.isNow ? 'font-bold text-ink' : 'font-medium text-muted') + '">' + d.label + '</span></div>';
      }).join('') + '</div></div>';
  }

  function inventoryStatus(s) {
    var seg = function (n, color) { return s.total ? '<span style="width:' + (n / s.total * 100) + '%;background:' + color + '"></span>' : ''; };
    var row = function (label, n, color) {
      return '<div class="flex items-center justify-between py-2.5 border-b border-line last:border-b-0 text-[13px]">' +
        '<span class="flex items-center gap-2.5"><i class="w-2 h-2 rounded-full" style="background:' + color + '"></i>' + label + '</span>' +
        '<span class="tnum">' + n + '</span></div>';
    };
    return '<div class="rounded-2xl border border-line bg-card shadow-soft p-5">' +
      '<h3 class="text-[13px] font-bold text-brand-deep">Inventory status</h3>' +
      '<p class="text-[11px] text-muted mt-0.5">Where everything stands right now</p>' +
      '<div class="mt-5 flex h-1.5 rounded-full overflow-hidden" style="background:var(--bar-track)" role="img" aria-label="' + s.available + ' available, ' + s.borrowed + ' borrowed, ' + s.maintenance + ' in maintenance">' +
      seg(s.available, 'var(--avail)') + seg(s.borrowed, 'var(--borrow)') + seg(s.maintenance, 'var(--maint)') + '</div>' +
      '<div class="mt-3">' + row('Available', s.available, 'var(--avail)') + row('Borrowed', s.borrowed, 'var(--borrow)') + row('Maintenance', s.maintenance, 'var(--maint)') + '</div></div>';
  }

  function activityTable(loans) {
    return '<div class="overflow-x-auto rounded-2xl shadow-soft"><div class="min-w-[610px] rounded-2xl border border-line bg-card overflow-hidden">' +
      '<div class="activity-grid px-4 py-3 bg-head text-[13px] font-bold"><span>Equipment</span><span>Borrower</span><span>Dates</span><span class="activity-status">Status</span></div>' +
      loans.map(function (l) {
        return '<div class="activity-grid px-4 py-3.5 text-[13px] border-t border-line">' +
          '<span class="truncate font-medium">' + esc(l.name) + '</span>' + borrowerCell(l) +
          '<span class="tnum text-muted">' + loanPeriod(l) + '</span>' +
          '<span class="activity-status">' + pill(loanStatus(l)) + '</span></div>';
      }).join('') + '</div></div>';
  }

  function itemCard(e) {
    var st = itemStatus(e), al = activeLoanFor(e.id), foot;
    if (st === 'available') foot = '<span class="text-[11px] text-muted">Ready to borrow</span>';
    else if (st === 'borrowed') {
      var late = loanStatus(al) === 'overdue';
      foot = '<span class="text-[11px] ' + (late ? 't-bad font-semibold' : 'text-muted') + '">' + (late ? 'Late since ' : 'Back ') + fmt(al.end) + '</span>';
    } else foot = '<span class="text-[11px] text-muted">Being repaired</span>';
    return '<div class="rounded-2xl bg-card border border-line shadow-soft p-4 flex flex-col gap-3">' +
      mediaTile(e, 'w-11 h-11') +
      '<div class="min-w-0"><p class="font-semibold text-[15px] leading-snug">' + esc(e.name) + '</p><p class="text-xs text-muted mt-0.5">' + esc(e.category) + '</p></div>' +
      '<div class="mt-auto flex items-center justify-between gap-2">' + pill(st) + foot + '</div></div>';
  }

  function viewApprovals() {
    var groups = pendingLoanGroups();
    var body;
    if (!groups.length) {
      body = emptyState('check', "You're all caught up", 'New borrow requests will land here for you to approve or reject.');
    } else {
      body = '<div class="grid gap-3">' + groups.map(function (group) {
        var firstLoan = group[0];
        var allPending = group.length > 0 && group.every(function (loan) {
          return loan.status === 'pending';
        });
        var allAvailable = group.length > 0 && group.every(function (loan) {
          var equipment = eqById(loan.equipmentId);
          return equipment && itemStatus(equipment) === 'available';
        });
        var firstEquipment = eqById(firstLoan.equipmentId);
        var itemRows = group.map(function (loan) {
          var equipment = eqById(loan.equipmentId);
          var status = equipment ? itemStatus(equipment) : 'maintenance';
          var activeLoan = equipment ? activeLoanFor(equipment.id) : null;
          var note = status === 'available'
            ? 'Ready to lend'
            : status === 'borrowed' && activeLoan
              ? 'On loan until ' + fmt(activeLoan.end)
              : equipment ? 'In maintenance' : 'No longer in inventory';
          return '<div class="flex flex-wrap items-center gap-2 text-xs text-muted">' +
            '<span class="font-medium text-primary">' + esc(loan.name) +
            (equipment ? ' · ' + esc(equipmentTag(equipment)) : '') + '</span>' +
            pill(status) + '<span>' + esc(note) + '</span></div>';
        }).join('');
        var groupTitle = esc(firstLoan.name) + (group.length > 1
          ? ' and ' + esc(plural(group.length - 1, 'more item'))
          : '');
        var firstStatus = firstEquipment ? itemStatus(firstEquipment) : 'maintenance';
        var firstActiveLoan = firstEquipment ? activeLoanFor(firstEquipment.id) : null;
        var singleAvailability = firstStatus === 'available'
          ? 'Ready to lend'
          : firstStatus === 'borrowed' && firstActiveLoan
            ? 'On loan until ' + fmt(firstActiveLoan.end)
            : firstEquipment ? 'In maintenance' : 'No longer in inventory';
        var availabilitySummary = group.length === 1
          ? '<span class="text-xs font-semibold ' +
            (firstStatus === 'available' ? '' : 'text-muted') + '"' +
            (firstStatus === 'available' ? ' style="color:var(--ok-fg)"' : '') +
            '>' + esc(singleAvailability) + '</span>'
          : allAvailable
            ? '<span class="text-xs font-semibold" style="color:var(--ok-fg)">Ready to lend</span>'
            : '<span class="text-xs font-semibold text-muted">Check item availability</span>';
        var itemsDetails = group.length > 1
          ? '<details class="approval-items-details mt-2">' +
            '<summary class="btn btn-ghost btn-sm">See items (' + group.length + ')</summary>' +
            '<div class="mt-2 grid gap-1">' + itemRows + '</div></details>'
          : '';
        var singleItemTag = group.length === 1 && firstEquipment
          ? '<span class="text-xs text-muted">· ' + esc(equipmentTag(firstEquipment)) + '</span>'
          : '';
        return '<div class="rounded-2xl bg-card border border-line shadow-soft p-4 sm:p-5 flex flex-wrap items-center gap-4">' +
          mediaTile(firstEquipment, 'w-12 h-12') +
          '<div class="min-w-[220px] flex-1"><div class="flex flex-wrap items-center gap-2">' +
          '<p class="font-semibold">' + groupTitle + '</p>' + singleItemTag + availabilitySummary + '</div>' +
          '<p class="text-sm text-muted mt-0.5">' + esc(borrowerName(firstLoan)) + ' · <span class="tnum">' + loanPeriod(firstLoan) + '</span></p>' +
          itemsDetails + '</div>' +
          '<div class="flex gap-2 ml-auto">' +
          '<button class="btn btn-danger" data-action="reject" data-id="' + firstLoan.id + '"' +
          (!allPending ? ' disabled title="This grouped request is no longer fully pending"' : '') + '>' +
          icon('x', 'w-4 h-4') + (group.length > 1 ? 'Reject all' : 'Reject') + '</button>' +
          '<button class="btn btn-primary" data-action="approve" data-id="' + firstLoan.id + '" ' +
          (!allPending || !allAvailable ? 'disabled title="Every item in this request must be available"' : '') + '>' +
          icon('check', 'w-4 h-4') + (!firstLoan.borrowerUid
            ? group.length > 1 ? 'Approve all & check out' : 'Approve & check out'
            : group.length > 1 ? 'Approve all' : 'Approve') + '</button>' +
          '</div></div>';
      }).join('') + '</div>';
    }
    return pageHeader('Approval queue', groups.length ? plural(groups.length, 'request') + ' waiting for your review.' : 'Nothing is waiting for review.') +
      '<div class="mt-8">' + body + '</div>';
  }

  function returnRequestedTime(value) {
    var date = value && typeof value.toDate === 'function' ? value.toDate() : new Date(value);
    if (!value || isNaN(date.getTime())) return 'Time unavailable';
    return MON[date.getMonth()] + ' ' + date.getDate() + ', ' + date.getFullYear() +
      ' at ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }
  function viewReturnVerification() {
    var list = db.loans.filter(function (loan) { return loan.status === 'return_pending'; })
      .sort(function (a, b) {
        var aTime = a.returnRequestedAt && typeof a.returnRequestedAt.toMillis === 'function'
          ? a.returnRequestedAt.toMillis() : a.updatedAt || 0;
        var bTime = b.returnRequestedAt && typeof b.returnRequestedAt.toMillis === 'function'
          ? b.returnRequestedAt.toMillis() : b.updatedAt || 0;
        return aTime - bTime;
      });
    var body = list.length
      ? '<div class="grid gap-3">' + list.map(function (loan) {
        var equipment = eqById(loan.equipmentId);
        return '<div class="rounded-2xl bg-card border border-line shadow-soft p-4 sm:p-5 flex flex-wrap items-center gap-4">' +
          mediaTile(equipment, 'w-12 h-12') +
          '<div class="min-w-[220px] flex-1"><div class="flex flex-wrap items-center gap-2"><p class="font-semibold">' + esc(loan.name) + '</p>' + pill('return_pending') + '</div>' +
          '<p class="text-sm text-muted mt-1">' + esc(borrowerName(loan)) + (equipment ? ' · ' + esc(equipmentTag(equipment)) : '') + '</p>' +
          '<p class="text-xs text-muted mt-1">Reported ' + esc(returnRequestedTime(loan.returnRequestedAt)) + '</p>' +
          '<div class="mt-3"><label class="sr-only" for="return-reason-' + loan.id + '">Reason for not verifying return</label>' +
          '<input id="return-reason-' + loan.id + '" data-rejection-reason="' + loan.id + '" class="field w-full" maxlength="300" placeholder="Reason required if return is not verified"></div></div>' +
          '<div class="flex gap-2 ml-auto">' +
          '<button class="btn btn-danger" data-action="reject-return" data-id="' + loan.id + '">Reject</button>' +
          '<button class="btn btn-primary" data-action="verify-return" data-id="' + loan.id + '">' + icon('check', 'w-4 h-4') + 'Confirm return</button>' +
          '</div></div>';
      }).join('') + '</div>'
      : emptyState('check', 'No returns to verify', 'User-reported returns will appear here while the equipment remains checked out.');
    return pageHeader('Return Verification', list.length ? plural(list.length, 'return') + ' waiting for your review.' : 'All reported returns have been reviewed.') +
      '<div class="mt-8">' + body + '</div>';
  }

  function fmtWhen(ms) {
    var d = new Date(ms), days = diffDays(today(), iso(d));
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 14) return days + ' days ago';
    return MON[d.getMonth()] + ' ' + d.getDate();
  }
  var ROLE_LABEL = { student: 'Student', faculty: 'Faculty' };
  function rolePill(role) {
    var known = ROLE_LABEL[role] || 'Student';
    var color = role === 'faculty' ? 'purple' : 'blue';
    var vars = color === 'purple'
      ? 'color:#7c3aed;background:#f2e9ff;border-color:#d9c2ff'
      : 'color:#1d4ed8;background:#e5efff;border-color:#bfd7ff';
    return '<span class="pill" style="' + vars + '">' + known.toUpperCase() + '</span>';
  }
  function pendingTab() {
    var list = pendingRequests().slice().sort(function (a, b) { return a.submittedAt - b.submittedAt; });
    if (!list.length) {
      return emptyState('check', "You're all caught up", 'New access requests from students and faculty will show up here.');
    }
    var C = 'grid-cols-[minmax(0,1.4fr)_100px_minmax(0,1.6fr)_100px_minmax(0,1.6fr)]';
    return '<div class="overflow-x-auto rounded-2xl shadow-soft"><div class="min-w-[720px] rounded-2xl border border-line bg-card overflow-hidden">' +
      '<div class="grid ' + C + ' gap-3 px-4 py-3 bg-head text-[13px] font-bold"><span>Name</span><span>Role</span><span>Email</span><span>Requested</span><span class="text-right">Action</span></div>' +
      list.map(function (r) {
        return '<div class="grid ' + C + ' gap-3 px-4 py-3.5 items-center text-[13px] border-t border-line">' +
          '<span class="truncate font-medium">' + esc(r.name) +
          (r.college || r.course ? '<span class="block text-[11px] text-muted">' + esc(collegeShortcut(r.college || r.course)) + '</span>' : '') + '</span>' +
          '<span>' + rolePill(r.role) + '</span>' +
          '<span class="truncate text-muted">' + esc(r.email) +
          (r.idNumber ? '<span class="block text-[11px]">ID: ' + esc(r.idNumber) + '</span>' : '') + '</span>' +
          '<span class="text-muted">' + esc(fmtWhen(r.submittedAt)) + '</span>' +
          '<div class="flex justify-end gap-2">' +
          '<button class="btn btn-primary btn-sm" data-action="approve-request" data-id="' + r.id + '">' + icon('check', 'w-3.5 h-3.5') + 'Approve</button>' +
          '<button class="btn btn-danger btn-sm" data-action="reject-request" data-id="' + r.id + '">' + icon('x', 'w-3.5 h-3.5') + 'Reject</button></div></div>';
      }).join('') + '</div></div>';
  }
  function accountsTab() {
    var list = db.accounts.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    var notices = '';
    if (!list.length) {
      return notices + emptyState('userplus', 'No accounts yet', 'Approve a pending request and it will show up here as an active account.');
    }
    var C = 'grid-cols-[minmax(0,1.4fr)_100px_minmax(0,1.6fr)_110px_44px]';
    return '<div class="overflow-x-auto rounded-2xl shadow-soft"><div class="min-w-[680px] rounded-2xl border border-line bg-card overflow-hidden">' +
      notices +
      '<div class="grid ' + C + ' gap-3 px-4 py-3 bg-head text-[13px] font-bold"><span>Name</span><span>Role</span><span>Email</span><span>Status</span><span></span></div>' +
      list.map(function (a) {
        return '<div class="grid ' + C + ' gap-3 px-4 py-3.5 items-center text-[13px] border-t border-line">' +
          '<span class="truncate font-medium">' + esc(a.name) + '</span>' +
          '<span>' + rolePill(a.role) + '</span>' +
          '<span class="truncate text-muted">' + esc(a.email) + '</span>' +
          '<span>' + pill(a.status === 'revoked' ? 'revoked' : 'active') + '</span>' +
          '<button class="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-tint text-muted" data-action="open-account" data-id="' + a.id + '" aria-label="Manage ' + esc(a.name) + '">\u22ee</button></div>';
      }).join('') + '</div></div>';
  }
  var COURSE_SHORTCUTS = [
    { short: 'BSIT', full: 'BS Information Technology' },
    { short: 'BSCS', full: 'BS Computer Science' },
    { short: 'BSCRIM', full: 'BS Criminology' },
    { short: 'BSN', full: 'BS Nursing' },
    { short: 'BS Psychology', full: 'BS Psychology' },
    { short: 'BSA', full: 'BS Accountancy' },
    { short: 'BSCE', full: 'BS Civil Engineering' },
    { short: 'BEEd', full: 'Bachelor of Elementary Education' },
    { short: 'BSEd', full: 'Bachelor of Secondary Education' },
    { short: 'BSHM', full: 'BS Hospitality Management' }
  ];
  var FACULTY_COLLEGE_SHORTCUTS = [
    { short: 'CITE', full: 'College of Information and Technology Education' },
    { short: 'CCJE', full: 'College of Criminal Justice Education' },
    { short: 'COHS', full: 'College of Health Sciences' },
    { short: 'CBMA', full: 'College of Business Management and Accountancy' },
    { short: 'CEA', full: 'College of Engineering and Architecture' },
    { short: 'CTE', full: 'College of Teacher Education' },
    { short: 'CHTM', full: 'College of Hospitality and Tourism Management' },
    { short: 'CHS', full: 'College of Human Sciences' }
  ];
  var COLLEGE_SHORTCUTS = COURSE_SHORTCUTS.concat(FACULTY_COLLEGE_SHORTCUTS);
  function collegeShortcut(value) {
    var text = typeof value === 'string' ? value.trim() : '';
    if (!text) return '';
    var normalized = text.toLowerCase();
    for (var i = 0; i < COLLEGE_SHORTCUTS.length; i++) {
      var option = COLLEGE_SHORTCUTS[i];
      if (normalized === option.short.toLowerCase() ||
          normalized === option.full.toLowerCase() ||
          normalized === (option.full + ' (' + option.short + ')').toLowerCase()) {
        return option.short;
      }
    }
    return text;
  }
  var COURSES = COURSE_SHORTCUTS.concat(FACULTY_COLLEGE_SHORTCUTS).map(function (option) {
    return option.short;
  });
  function roleToggle(key, label, active) {
    return '<button data-action="users-role" data-value="' + key + '" aria-pressed="' + active + '" class="px-4 py-2 rounded-xl text-sm font-semibold border ' +
      (active ? 'bg-[color:var(--btn-bg)] text-white border-transparent' : 'bg-card text-ink border-line hover:bg-tint') + '">' + label + '</button>';
  }
  function viewUsers() {
    var accounts = db.accounts;
    var roleFilter = state.filter.usersRole, course = state.filter.usersCourse, q = state.q.users.trim().toLowerCase();
    var cards = [
      ['Total users', accounts.length, false],
      ['Students', accounts.filter(function (a) { return a.role === 'student'; }).length, false],
      ['Faculty', accounts.filter(function (a) { return a.role === 'faculty'; }).length, false],
      ['With overdue returns', accounts.filter(function (a) { return userStatus(a) === 'overdue'; }).length, true]
    ];
    var rows = accounts.filter(function (a) {
      return (roleFilter === 'all' || a.role === roleFilter) &&
        (course === 'all' || collegeShortcut(a.course || a.college) === course) &&
        (!q || (a.name + ' ' + a.email).toLowerCase().indexOf(q) !== -1);
    }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    var courseOptions = '<option value="all">All courses / colleges</option>' + COURSES.map(function (c) {
      return '<option value="' + esc(c) + '"' + (course === c ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('');

    var table;
    if (rows.length) {
      var C = 'grid-cols-[32px_minmax(64px,1fr)_minmax(0,1fr)_44px_32px_40px] sm:grid-cols-[minmax(0,1.3fr)_minmax(64px,1fr)_minmax(0,1fr)_44px_48px_48px] lg:grid-cols-[minmax(0,1.3fr)_80px_minmax(0,1.3fr)_55px_100px_56px] xl:grid-cols-[minmax(0,1.6fr)_110px_minmax(0,1.5fr)_90px_120px_56px]';
      table = '<div class="overflow-x-auto rounded-2xl shadow-soft"><div class="w-full min-w-0 lg:min-w-[900px] rounded-2xl border border-line bg-card overflow-hidden">' +
        '<div class="grid ' + C + ' gap-x-1 gap-y-3 sm:gap-x-2 lg:gap-x-3 px-1 sm:px-2 lg:px-4 py-3 bg-head text-[10px] sm:text-[12px] lg:text-[13px] font-bold"><span>User</span><span class="text-center">Role</span><span class="truncate text-center">Course / Department</span><span class="text-center sm:text-left">Items out</span><span class="text-right sm:text-left">Status</span><span class="text-center">Actions</span></div>' +
        rows.map(function (a) {
          var st = userStatus(a), summary = userSummary(a);
          var disabled = a.status === 'revoked';
          var accountAction = disabled ? 'restore-account' : 'revoke-account';
          var accountActionLabel = disabled ? 'Enable account' : 'Disable account';
          return '<div class="grid ' + C + ' gap-x-1 gap-y-3 sm:gap-x-2 lg:gap-x-3 px-1 sm:px-2 lg:px-4 py-3.5 items-center text-[13px] border-t border-line hover:bg-tint cursor-pointer" data-action="open-user" data-id="' + a.id + '">' +
            '<span class="flex items-center justify-center sm:justify-start gap-3 min-w-0">' +
            userAvatar(a, 'w-7 h-7 sm:w-9 sm:h-9', 'text-[10px] sm:text-xs') +
            '<span class="hidden sm:block min-w-0"><span class="block font-medium truncate">' + esc(a.name) + '</span><span class="block text-[11px] text-muted truncate">' + esc(a.email) + '</span></span></span>' +
            '<span class="truncate text-center">' + rolePill(a.role) + '</span>' +
            '<span class="truncate text-center text-muted">' + esc(collegeShortcut(a.course || a.college) || '\u2014') + '</span>' +
            '<span class="tnum text-center md:text-left">' + summary.itemsOut + '</span>' +
            '<span class="flex flex-col items-center lg:items-start">' +
            '<span class="pill pill-' + st + ' pill-icon-only lg:hidden" role="img" aria-label="' + esc(LABEL[st] || st) + '" title="' + esc(LABEL[st] || st) + '">' + pillIcon(st) + '</span>' +
            '<span class="hidden lg:inline-flex">' + pill(st) + '</span></span>' +
            '<span class="flex items-center justify-center" data-stop-row>' +
            '<details class="user-actions-mobile user-table-actions" data-stop-row data-action="user-actions-toggle">' +
            '<summary aria-label="Actions for ' + esc(a.name) + '" title="Actions">\u22ee</summary>' +
            '<div class="user-actions-menu">' +
            '<button data-action="reset-user-password" data-id="' + a.id + '">Reset password</button>' +
            '<button data-action="' + accountAction + '" data-id="' + a.id + '">' + accountActionLabel + '</button>' +
            '<button class="user-actions-delete" data-action="delete-user-account" data-id="' + a.id + '">Delete</button>' +
            '</div></details></span></div>';
        }).join('') + '</div></div>';
    } else if (!accounts.length) {
      table = emptyState('users', 'No users yet', 'Once you approve an account request, that person shows up here.');
    } else {
      table = emptyState('search', 'No matching users', 'Try another search or switch the filters back to All.');
    }

    return pageHeader('Users', 'Manage users by role and course.') +
      '<div class="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">' +
      cards.map(function (c) {
        return '<div class="rounded-2xl bg-card border border-line shadow-soft px-5 py-5">' +
          '<span class="block font-display font-medium text-[2.2rem] leading-none tnum ' + (c[2] ? 't-bad' : 'text-brand-deep') + '">' + c[1] + '</span>' +
          '<span class="block mt-2.5 text-sm text-muted">' + c[0] + '</span></div>';
      }).join('') + '</div>' +
      '<div class="mt-6 flex flex-wrap items-center gap-2">' +
      roleToggle('all', 'All', roleFilter === 'all') + roleToggle('student', 'Students', roleFilter === 'student') + roleToggle('faculty', 'Faculty', roleFilter === 'faculty') +
      '<select data-action="users-course" class="field w-auto ml-auto">' + courseOptions + '</select>' +
      searchBox('users', 'Search name or email') +
      '</div>' +
      '<div class="mt-5">' + table + '</div>' +
      '<p class="mt-3 text-xs text-muted">Showing ' + rows.length + ' of ' + accounts.length + ' users</p>';
  }

  function selectChatUser(id) {
    if (!db.accounts.some(function (account) { return account.id === id; })) return;
    if (chatMessagesUnsubscribe) chatMessagesUnsubscribe();
    state.chatUserId = id;
    state.chatMessages = [];
    state.chatError = null;
    state.chatDraft = '';
    markChatRead(id);
    chatMessagesUnsubscribe = chatsCol.doc(id).collection('messages')
      .orderBy('createdAt')
      .onSnapshot(function (snap) {
        state.chatMessages = snap.docs.map(function (doc) {
          return Object.assign({}, doc.data(), { id: doc.id });
        });
        state.chatError = null;
        if (state.view === 'messages') render();
      }, function (err) {
        state.chatError = err.message || 'Could not load this conversation.';
        if (state.view === 'messages') render();
      });
    render();
  }

  function chatName(name) {
    return Array.from(String(name || '')).slice(0, 150).join('');
  }

  function notifyAdminChatReply(borrowerUid, messageId) {
    var endpoint = String(window.LENDY_APPROVAL_API_URL || '').trim().replace(/\/+$/, '');
    if (!endpoint) return Promise.reject(new Error('The approval service URL is not configured.'));
    if (!auth.currentUser) return Promise.reject(new Error('Your admin sign-in has expired.'));

    return auth.currentUser.getIdToken()
      .then(function (idToken) {
        return fetch(endpoint + '/notify-admin-chat', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + idToken,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ borrowerUid: borrowerUid, messageId: messageId })
        });
      })
      .then(function (response) {
        return response.json().then(function (body) {
          if (!response.ok) {
            throw new Error(body.error || 'Could not notify the borrower.');
          }
          return body;
        });
      });
  }

  function requestImmediateLoanPush(loanId) {
    var endpoint = String(window.LENDY_APPROVAL_API_URL || '').trim().replace(/\/+$/, '');
    if (!endpoint || !auth.currentUser) {
      console.error('Could not request an immediate loan status push.');
      toast('Status saved; its phone notification may be delayed while retry runs.', 'bad');
      return;
    }

    auth.currentUser.getIdToken()
      .then(function (idToken) {
        return fetch(endpoint + '/notify-loan-update', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + idToken,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ loanId: loanId })
        });
      })
      .then(function (response) {
        return response.json().then(function (body) {
          if (!response.ok) {
            throw new Error(body.error || 'Could not request the phone notification.');
          }
          return body;
        });
      })
      .then(function (result) {
        if (result.pushStatus === 'pending') {
          toast('Status saved; its phone notification is queued for retry.', 'bad');
        } else if (result.pushStatus === 'missing-account') {
          toast('Status saved, but the borrower account could not be notified.', 'bad');
        }
      })
      .catch(function (err) {
        console.error('Could not send an immediate loan status notification.', err);
        toast('Status saved; its phone notification may be delayed while retry runs.', 'bad');
      });
  }

  function sendChatMessage() {
    var account = db.accounts.find(function (item) { return item.id === state.chatUserId; });
    var text = state.chatDraft.trim();
    if (!account || !text) return;
    if (account.status === 'revoked') {
      toast('This account is disabled and cannot receive messages.', 'bad');
      return;
    }

    var chatRef = chatsCol.doc(account.id);
    var messageRef = chatRef.collection('messages').doc();
    var batch = fsdb.batch();
    batch.set(chatRef, {
      userId: account.id,
      userName: chatName(account.name || account.email || 'User'),
      userEmail: account.email || '',
      lastMessage: text,
      lastMessageAt: firebase.firestore.FieldValue.serverTimestamp(),
      lastSenderId: currentUser.uid,
      lastSenderRole: 'admin'
    }, { merge: true });
    batch.set(messageRef, {
      senderId: currentUser.uid,
      senderName: chatName(profileData().name),
      senderRole: 'admin',
      senderPhoto: profileData().photo || null,
      text: text,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    batch.commit().then(function () {
      state.chatDraft = '';
      render();
      notifyAdminChatReply(account.id, messageRef.id).then(function (result) {
        if (result.pushStatus === 'pending') {
          toast('Message sent; the phone notification is queued for retry.', 'bad');
        }
      }).catch(function (err) {
        console.error('Could not send an immediate admin chat notification.', err);
        toast('Message sent, but its phone notification may be delayed.', 'bad');
      });
    }).catch(fail('Could not send message'));
  }

  function resizeChatInput(input) {
    input.style.height = 'auto';
    var maxHeight = 128;
    input.style.height = Math.min(input.scrollHeight, maxHeight) + 'px';
    input.style.overflowY = input.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }

  function chatTime(timestamp) {
    if (!timestamp || typeof timestamp.toDate !== 'function') return '';
    return timestamp.toDate().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function chatDate(timestamp) {
    if (!timestamp || typeof timestamp.toDate !== 'function') return '';
    var date = timestamp.toDate();
    var now = new Date();
    var todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var messageDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    var daysAgo = Math.round((todayDate - messageDate) / 86400000);
    if (daysAgo === 0) return 'Today';
    if (daysAgo === 1) return 'Yesterday';
    return date.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function viewMessages() {
    var query = state.q.messages.trim().toLowerCase();
    var selected = db.accounts.find(function (account) { return account.id === state.chatUserId; });
    var accounts = db.accounts.filter(function (account) {
      return !query || (account.name + ' ' + account.email).toLowerCase().indexOf(query) !== -1;
    }).slice().sort(function (a, b) {
      var aChat = db.chats.find(function (chat) { return chat.id === a.id; });
      var bChat = db.chats.find(function (chat) { return chat.id === b.id; });
      var aTime = aChat && aChat.lastMessageAt && typeof aChat.lastMessageAt.toMillis === 'function'
        ? aChat.lastMessageAt.toMillis() : 0;
      var bTime = bChat && bChat.lastMessageAt && typeof bChat.lastMessageAt.toMillis === 'function'
        ? bChat.lastMessageAt.toMillis() : 0;
      return bTime - aTime || a.name.localeCompare(b.name);
    });
    var userList = accounts.length
      ? '<div class="divide-y divide-[color:var(--line)]">' + accounts.map(function (account) {
          var chat = db.chats.find(function (item) { return item.id === account.id; });
          var active = selected && selected.id === account.id;
          var unread = isChatUnread(chat);
          var rowStyle = unread
            ? 'background:#dff3ea;border-left:4px solid #0e5a4d'
            : active ? 'background:#edf6f2;border-left:4px solid #9bc9b8' : 'border-left:4px solid transparent';
          return '<div class="chat-user-row flex items-center gap-2 px-2 transition hover:bg-tint/60' +
            (active ? ' chat-user-row-active' : '') + '" style="' + rowStyle + '">' +
            '<button type="button" data-action="select-chat" data-id="' + esc(account.id) + '" class="min-w-0 flex-1 text-left flex items-center gap-3 py-3">' +
            userAvatar(account, 'w-10 h-10', 'text-sm') +
            '<span class="min-w-0 flex-1"><span class="block truncate text-sm ' + (unread ? 'font-bold text-brand-deep' : 'font-semibold') + '">' + esc(account.name || account.email || 'User') + '</span>' +
            '<span class="block truncate text-xs mt-0.5 ' + (unread ? 'font-semibold text-brand-deep' : 'text-muted') + '">' +
            esc(chat && chat.lastMessage ? chat.lastMessage : account.email || 'Start a conversation') +
            '</span></span>' +
            (unread ? '<span class="shrink-0 rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white">New</span>' : '') +
            (account.status === 'revoked' ? '<span class="pill pill-revoked text-[10px]">Disabled</span>' : '') +
            '</button><details class="user-actions-mobile chat-actions shrink-0" data-stop-row>' +
            '<summary aria-label="Actions for ' + esc(account.name || 'user') + '" title="Conversation actions">\u22ee</summary>' +
            '<div class="user-actions-menu">' +
            '<button type="button" data-action="open-user" data-id="' + esc(account.id) + '">View profile</button>' +
            '<button type="button" class="user-actions-delete" data-action="delete-conversation" data-id="' + esc(account.id) + '">Delete conversation</button>' +
            '</div></details></div>';
        }).join('') + '</div>'
      : emptyState('users', 'No users found', query ? 'Try another name or email.' : 'Approve an account before starting a conversation.');
    var conversation;
    if (!selected) {
      conversation = '<div class="flex flex-1 min-h-0 items-center justify-center p-8">' +
        emptyState('messages', 'Select a user', 'Choose an account to start or continue a private conversation.') +
        '</div>';
    } else {
      var previousMessageDate = null;
      var bubbles = state.chatMessages.length
        ? '<div class="flex flex-col gap-3">' + state.chatMessages.map(function (message) {
            var mine = message.senderId === currentUser.uid;
            var system = message.senderRole === 'system';
            var messageTimestamp = message.createdAt && typeof message.createdAt.toDate === 'function'
              ? message.createdAt.toDate() : null;
            var messageDate = messageTimestamp
              ? messageTimestamp.getFullYear() + '-' + messageTimestamp.getMonth() + '-' + messageTimestamp.getDate()
              : null;
            var dateDivider = messageDate && messageDate !== previousMessageDate
              ? '<div class="py-2 text-center text-[11px] font-medium text-muted">' + esc(chatDate(message.createdAt)) + '</div>'
              : '';
            previousMessageDate = messageDate;
            var imageData = typeof message.imageData === 'string' &&
              message.imageData.length <= 600000 &&
              /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(message.imageData)
              ? message.imageData : '';
            var imageContent = imageData
              ? '<button type="button" data-action="preview-chat-image" data-id="' + esc(message.id) +
                '" class="chat-image-preview block max-w-full cursor-zoom-in" aria-label="View image from ' +
                esc(mine ? 'admin' : selected.name || 'user') + '">' +
                '<img src="' + esc(imageData) + '" alt="Chat image (select to enlarge)" class="max-h-64 max-w-full rounded-xl object-contain"></button>'
              : '';
            var messageText = typeof message.text === 'string' ? message.text : '';
            var textContent = messageText
              ? '<p class="text-sm whitespace-pre-wrap break-words">' + esc(messageText) + '</p>'
              : '';
            var checkoutParts = system
              ? /^The (.+) was successfully checked out by (.+) on (.+)\.$/.exec(messageText)
              : null;
            var checkoutTextContent = checkoutParts
              ? '<p class="text-sm whitespace-pre-wrap break-words">The <strong>' + esc(checkoutParts[1]) +
                '</strong> was successfully checked out by <strong>' + esc(checkoutParts[2]) +
                '</strong> on <strong>' + esc(checkoutParts[3]) + '</strong>.</p>'
              : textContent;
            var messageContent = '<div class="chat-message-content flex flex-col ' + (mine ? 'items-end' : 'items-start') + ' mb-1">' +
              '<p class="mb-1 px-2 text-[10px] text-muted">' +
              (mine ? 'Admin · ' : esc(selected.name || 'User') + ' · ') + esc(chatTime(message.createdAt)) +
              '</p><div class="chat-message-bubble rounded-2xl px-4 py-2.5 ' +
              (mine ? 'bg-[color:var(--btn-bg)] text-white' : 'bg-tint text-ink') + '">' +
              imageContent + textContent +
              (!imageContent && !textContent ? '<p class="text-sm text-muted">Image unavailable</p>' : '') +
              '</div></div>';
            if (system) {
              messageContent = checkoutParts
                ? '<div class="flex flex-col items-center mb-1">' +
                  '<div class="max-w-[85%] rounded-xl bg-emerald-50 px-4 py-2.5 text-center text-emerald-900">' +
                  checkoutTextContent + '</div></div>'
                : '<div class="flex flex-col items-center mb-1">' +
                  '<p class="mb-1 px-2 text-[10px] text-muted">System · ' + esc(chatTime(message.createdAt)) +
                  '</p><div class="max-w-[85%] rounded-xl bg-tint px-4 py-2.5 text-center text-muted">' +
                  textContent + '</div></div>';
            }
            return dateDivider + (system
              ? '<div class="flex justify-center">' + messageContent + '</div>'
              : mine
              ? '<div class="flex justify-end">' + messageContent + '</div>'
              : '<div class="flex items-end gap-2">' +
                userAvatar(selected, 'w-8 h-8', 'text-[10px]') + messageContent + '</div>');
          }).join('') + '</div>'
        : '<div class="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6 py-10">' +
          userAvatar(selected, 'w-16 h-16', 'text-xl') +
          '<p class="mt-4 font-semibold text-base">' + esc(selected.name || 'User') + '</p>' +
          '<p class="mt-6 text-sm text-muted">This is the start of the conversation</p></div>';
      var disabled = selected.status === 'revoked';
      var selectedCollege = collegeShortcut(selected.course || selected.college);
      var selectedRole = ROLE_LABEL[selected.role] || 'User';
      conversation =
        '<div class="flex flex-1 min-h-0 flex-col">' +
        '<div class="border-b border-line px-4 sm:px-5 py-3 sm:py-4 flex items-center gap-3">' +
        '<button type="button" data-action="back-chat-list" class="md:hidden shrink-0 w-9 h-9 rounded-lg flex items-center justify-center hover:bg-tint" aria-label="Back to users">' +
        icon('chevronleft', 'w-5 h-5') + '</button>' +
        userAvatar(selected, 'w-10 h-10', 'text-sm') +
        '<div class="min-w-0"><p class="font-semibold truncate">' + esc(selected.name || 'User') + '</p>' +
        '<p class="hidden md:block text-xs text-muted truncate">' + esc(selected.email || '') + '</p>' +
        '<p class="md:hidden text-[11px] text-muted truncate">' +
        esc([selectedCollege, selectedRole].filter(Boolean).join(' · ')) +
        '</p></div>' +
        '<details class="user-actions-mobile shrink-0 ml-auto" data-stop-row>' +
        '<summary aria-label="Conversation actions" title="Conversation actions">\u22ee</summary>' +
        '<div class="user-actions-menu">' +
        '<button type="button" data-action="open-user" data-id="' + esc(selected.id) + '">View profile</button>' +
        '<button type="button" class="user-actions-delete" data-action="delete-conversation" data-id="' + esc(selected.id) + '">Delete conversation</button>' +
        '</div></details></div>' +
        (state.chatError ? '<p class="px-5 py-3 text-sm text-red-600">' + esc(state.chatError) + '</p>' : '') +
        '<div id="chat-message-list" class="flex-1 overflow-y-auto p-5">' + bubbles + '</div>' +
        (disabled
          ? '<p class="border-t border-line p-4 text-sm text-muted">Messaging is unavailable while this account is disabled.</p>'
          : '<form data-form="chat" class="border-t border-line p-4 flex items-end gap-2">' +
            '<textarea id="chat-input" data-chat-input rows="1" maxlength="500" placeholder="Write a message..." ' +
            'class="field min-h-[44px] max-h-32 resize-none flex-1 overflow-y-hidden">' + esc(state.chatDraft) + '</textarea>' +
            '<button type="submit" class="btn btn-primary h-11">' + icon('send', 'w-4 h-4') + 'Send</button></form>') +
        '</div>';
    }

    return pageHeader('Messages', 'Private conversations with your users.') +
      (chatListError
        ? '<div class="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Could not load conversations: ' +
          esc(chatListError.message || 'Check the Firestore chat read rules for this admin account.') +
          '</div>'
        : '') +
      (chatReadError
        ? '<div class="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Could not load conversation read status: ' +
          esc(chatReadError.message || 'Check the admin chat read metadata rules.') +
          '</div>'
        : '') +
      '<div class="mt-7 grid min-h-0 flex-1 grid-rows-1 gap-4 md:grid-cols-[minmax(250px,40%)_minmax(0,1fr)] lg:grid-cols-[minmax(260px,340px)_minmax(0,1fr)] lg:grid-rows-1">' +
      '<section class="' + (selected ? 'hidden md:flex' : 'flex') + ' min-h-0 flex-col rounded-2xl border border-line bg-card shadow-soft overflow-hidden">' +
      '<div class="border-b border-line p-4">' +
      '<h2 class="hidden lg:block font-display font-bold text-lg">Users</h2>' +
      '<div class="mt-3">' + searchBox('messages', 'Search name or email') + '</div>' +
      '<h2 class="mt-4 md:mt-3 lg:hidden font-display font-bold text-lg">Users</h2></div>' +
      '<div class="flex-1 min-h-0 overflow-y-auto">' + userList + '</div></section>' +
      '<section class="' + (selected ? 'flex' : 'hidden md:flex') + ' min-h-0 flex-col rounded-2xl border border-line bg-card shadow-soft overflow-hidden">' +
      conversation + '</section></div>';
  }

  function viewRequests() {
    return pageHeader('Account Request', 'Review account requests and manage who can sign in.') +
      '<div class="mt-8">' + pendingTab() + '</div>';
  }


  function viewInventory() {
    var q = state.q.inventory.trim().toLowerCase(), f = state.filter.inventory;
    var categoryFilter = state.filter.inventoryCategory;
    var all = db.equipment;
    var counts = { all: 0, available: 0, reserved: 0, borrowed: 0, maintenance: 0 };
    var categories = [], seenCategories = Object.create(null);
    all.forEach(function (e) {
      var category = String(e.category || '').trim(), key = normName(category);
      if (key && !seenCategories[key]) {
        seenCategories[key] = true;
        categories.push(category);
      }
    });
    if (categoryFilter !== 'all' && !seenCategories[normName(categoryFilter)]) {
      categoryFilter = 'all';
      state.filter.inventoryCategory = 'all';
    }
    all.forEach(function (e) {
      if (categoryFilter === 'all' || normName(e.category) === normName(categoryFilter)) {
        counts.all++;
        counts[itemStatus(e)]++;
      }
    });
    var rows = all.filter(function (e) {
      return (f === 'all' || itemStatus(e) === f) &&
        (categoryFilter === 'all' || normName(e.category) === normName(categoryFilter)) &&
        (!q || (e.name + ' ' + e.category + ' ' + equipmentTag(e)).toLowerCase().indexOf(q) !== -1);
    });
    var categorySelect = '<select aria-label="Filter by category" data-action="inventory-category" class="field" style="width:auto;min-width:10rem">' +
      '<option value="all"' + (categoryFilter === 'all' ? ' selected' : '') + '>All categories</option>' +
      categories.map(function (category) {
        return '<option value="' + esc(category) + '"' +
          (normName(category) === normName(categoryFilter) ? ' selected' : '') + '>' + esc(category) + '</option>';
      }).join('') + '</select>';
    var C = 'grid-cols-[minmax(0,2fr)_minmax(0,1fr)_36px_80px] sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_100px_80px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.5fr)_88px]';
    var table = '';
    if (rows.length) {
      table = '<div class="overflow-x-auto rounded-2xl shadow-soft"><div class="w-full min-w-0 xl:min-w-[760px] rounded-2xl border border-line bg-card overflow-hidden">' +
        '<div class="grid ' + C + ' gap-x-1 gap-y-3 sm:gap-x-2 xl:gap-x-3 px-2 sm:px-4 py-3 bg-head text-[10px] sm:text-[13px] font-bold"><span>Equipment</span><span>Category</span><span class="text-right xl:text-left">Status</span><span class="text-right">Actions</span></div>' +
        rows.map(function (e) {
          var st = itemStatus(e), al = activeLoanFor(e.id), sub = '';
          if (al) sub = '<p class="mt-1 text-[11px] ' + (loanStatus(al) === 'overdue' ? 't-bad font-semibold' : 'text-muted') + '">' + esc(borrowerName(al)) + ' · due ' + fmt(al.end) + '</p>';
          var actionItems = '<button data-action="edit-equipment" data-id="' + e.id + '">Edit</button>';
          var qrBtn = '<button class="btn btn-ghost btn-sm btn-icon-only" data-action="qr" data-id="' + e.id + '" aria-label="Print QR label for ' + esc(e.name) + '" title="Print QR label">' + icon('qr', 'w-3.5 h-3.5') + '</button>';
          if (st === 'borrowed') actionItems = '<button data-action="return" data-id="' + al.id + '">Mark returned</button>' + actionItems;
          else if (st === 'reserved') actionItems = '<button data-action="cancel-reservation" data-id="' + al.id + '">Cancel reservation</button>' + actionItems;
          else if (st === 'available') actionItems = '<button data-action="maintenance-on" data-id="' + e.id + '">Maintenance</button>' + actionItems +
            '<button class="user-actions-delete" data-action="delete-item" data-id="' + e.id + '">Delete</button>';
          else actionItems += '<button data-action="maintenance-off" data-id="' + e.id + '">Back in service</button>' +
            '<button class="user-actions-delete" data-action="delete-item" data-id="' + e.id + '">Delete</button>';
          return '<div class="grid ' + C + ' gap-x-1 gap-y-3 sm:gap-x-2 xl:gap-x-3 px-2 sm:px-4 py-3 items-center text-[13px] border-t border-line">' +
            '<span class="flex items-center gap-1 sm:gap-3 min-w-0">' + mediaTile(e, 'w-6 h-6 sm:w-9 sm:h-9') + '<span class="min-w-0"><span class="block font-medium truncate">' + esc(e.name) + '</span><span class="block text-[11px] text-muted truncate">Tag: ' + esc(equipmentTag(e)) + '</span></span></span>' +
            '<span class="text-muted truncate">' + esc(e.category) + '</span>' +
            '<span class="min-w-0 max-w-full w-full flex flex-col items-end xl:items-start"><span class="hidden sm:inline-flex">' + pill(st) + '</span>' +
            '<span class="pill pill-' + st + ' pill-icon-only sm:hidden" role="img" aria-label="' + esc(LABEL[st] || st) + '" title="' + esc(LABEL[st] || st) + '">' + pillIcon(st) + '</span>' + sub + '</span>' +
            '<span class="flex items-center justify-end gap-1 sm:gap-2">' +
            qrBtn +
            '<details class="user-actions-mobile" data-stop-row data-action="user-actions-toggle">' +
            '<summary aria-label="Actions for ' + esc(e.name) + '" title="Actions">\u22ee</summary>' +
            '<div class="user-actions-menu">' + actionItems + '</div></details></span></div>';
        }).join('') + '</div></div>';
    } else if (!all.length) {
      table = emptyState('archive', 'Your inventory is empty', 'Add the equipment people can borrow. Everything on the dashboard updates as you go.',
        '<button class="btn btn-primary" data-action="open-add">' + icon('plus', 'w-4 h-4') + 'Add equipment</button>');
    } else {
      table = emptyState('search', 'No matching equipment', 'Try a different search or switch the filter back to All.');
    }
    return pageHeader('Inventory', plural(all.length, 'item') + ' registered. Track what is out, in, and being repaired.',
      '<button class="btn btn-primary" data-action="open-add">' + icon('plus', 'w-4 h-4') + 'Add equipment</button>') +
      '<div class="mt-8 flex flex-wrap items-center gap-2">' + searchBox('inventory', 'Search equipment') +
      categorySelect +
      chip('All', counts.all, f === 'all', 'inv-filter', 'all') + chip('Available', counts.available, f === 'available', 'inv-filter', 'available') +
      chip('Reserve', counts.reserved, f === 'reserved', 'inv-filter', 'reserved') +
      chip('Borrowed', counts.borrowed, f === 'borrowed', 'inv-filter', 'borrowed') + chip('Maintenance', counts.maintenance, f === 'maintenance', 'inv-filter', 'maintenance') +
      '</div><div class="mt-5">' + table + '</div>';
  }

  function viewHistory() {
    var q = state.q.history.trim().toLowerCase(), f = state.filter.history;
    var loans = db.loans.slice().sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    var counts = { all: loans.length, active: 0, pending: 0, overdue: 0, returned: 0, rejected: 0 };
    loans.forEach(function (l) {
      var st = loanStatus(l);
      if (st === 'approved' || st === 'overdue' || st === 'return_pending') counts.active++;
      if (counts[st] != null) counts[st]++;
    });
    var rows = loans.filter(function (l) {
      var st = loanStatus(l);
      var ok = f === 'all' || (f === 'active' ? (st === 'approved' || st === 'overdue' || st === 'return_pending') : st === f);
      return ok && (!q || (l.name + ' ' + borrowerName(l) + ' ' + (l.borrowerIdNumber || '')).toLowerCase().indexOf(q) !== -1);
    });
    var C = 'grid-cols-[minmax(0,1.6fr)_minmax(0,1.2fr)_minmax(0,1.4fr)_120px]';
    var table;
    if (rows.length) {
      table = '<div class="overflow-x-auto rounded-2xl shadow-soft"><div class="min-w-[640px] rounded-2xl border border-line bg-card overflow-hidden">' +
        '<div class="grid ' + C + ' gap-3 px-4 py-3 bg-head text-[13px] font-bold"><span>Equipment</span><span>Borrower</span><span>Dates</span><span class="history-status">Status</span></div>' +
        rows.map(function (l) {
          var st = loanStatus(l);
          return '<div class="grid ' + C + ' gap-3 px-4 py-3.5 items-center text-[13px] border-t border-line">' +
            '<span class="truncate font-medium">' + esc(l.name) + '</span>' + borrowerCell(l) +
            '<span class="tnum text-muted">' + loanPeriod(l) + '</span>' +
            '<span class="history-status">' + pill(st) + '</span></div>';
        }).join('') + '</div></div>';
    } else {
      table = loans.length ? emptyState('search', 'Nothing matches', 'Try another search or clear the filter to see every borrow.')
        : emptyState('scroll', 'No borrowing history yet', 'Every request, approval and return is recorded here.');
    }
    return pageHeader('Borrowing history', 'A record of all borrowing activity.') +
      '<div class="mt-8 flex flex-wrap items-center gap-2">' + searchBox('history', 'Search item or borrower') +
      chip('All', counts.all, f === 'all', 'hist-filter', 'all') + chip('Active', counts.active, f === 'active', 'hist-filter', 'active') +
      chip('Pending', counts.pending, f === 'pending', 'hist-filter', 'pending') + chip('Overdue', counts.overdue, f === 'overdue', 'hist-filter', 'overdue') +
      chip('Returned', counts.returned, f === 'returned', 'hist-filter', 'returned') + chip('Rejected', counts.rejected, f === 'rejected', 'hist-filter', 'rejected') +
      '</div><div class="mt-5">' + table + '</div>';
  }

  function viewNotifications() {
    var notes = buildNotifications();
    var unreadCount = notes.filter(function (n) { return !n.read; }).length;
    var body;
    if (!notes.length) body = emptyState('bell', 'Nothing needs your attention', 'Overdue items, due dates, new requests and repairs will show up here.');
    else body = '<div class="grid gap-3">' + notes.map(function (n) {
      var act = '';
      if (n.action) act = '<button class="btn btn-ghost btn-sm ml-auto" data-action="' + n.action.act + '"' +
        (n.action.id ? ' data-id="' + n.action.id + '"' : '') +
        (n.action.view ? ' data-view="' + n.action.view + '"' : '') +
        (n.action.filter ? ' data-filter="' + n.action.filter + '"' : '') +
        (n.action.chatUserId ? ' data-chat-user-id="' + esc(n.action.chatUserId) + '"' : '') +
        '>' + n.action.label + '</button>';
      var readStyle = n.read
        ? 'bg-gray-100 border-gray-200'
        : 'bg-emerald-100 border-emerald-400';
      var iconStyle = n.read
        ? 'background:#e5e7eb;color:#6b7280'
        : 'background:var(--' + n.tone + '-bg);color:var(--' + n.tone + '-fg)';
      return '<div class="rounded-2xl border shadow-soft p-4 flex items-center gap-4 ' + readStyle + '">' +
        '<span class="shrink-0 w-10 h-10 rounded-xl flex items-center justify-center" style="' + iconStyle + '">' + icon(n.icon, 'w-5 h-5') + '</span>' +
        '<div class="min-w-0 flex-1"><p class="font-semibold text-[15px] leading-snug ' + (n.read ? 'text-gray-500' : 'text-emerald-900') + '">' + esc(n.title) + '</p>' +
        '<p class="text-sm text-muted mt-0.5">' + esc(n.body) + '</p>' +
        '<p class="text-xs mt-1 ' + (n.read ? 'text-gray-400' : 'text-emerald-800') + '">' + esc(notificationReceivedTime(n.receivedAt)) + '</p></div>' + act + '</div>';
    }).join('') + '</div>';
    var error = notificationMetaError
      ? '<div class="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Could not save notification read status: ' +
        esc(notificationMetaError.message || 'Check the admin notification Firestore rules.') + '</div>'
      : '';
    return pageHeader('Notifications', unreadCount ? plural(unreadCount, 'unread notification') : 'All caught up.') +
      error + '<div class="mt-8">' + body + '</div>';
  }

  function detailRow(label, valueHtml) {
    return '<div class="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-line last:border-b-0 text-sm">' +
      '<span class="text-muted">' + esc(label) + '</span><span class="font-medium text-right">' + valueHtml + '</span></div>';
  }
  function profileCard(title, note, inner) {
    return '<section class="rounded-2xl bg-card border border-line shadow-soft p-5">' +
      '<h2 class="font-display font-bold text-base text-brand-deep">' + title + '</h2>' +
      (note ? '<p class="text-xs text-muted mt-0.5">' + note + '</p>' : '') + inner + '</section>';
  }
  function profileField(label, valueHtml) {
    return '<div class="px-5 py-3.5 border-b border-line flex flex-col gap-0.5">' +
      '<span class="text-xs text-muted">' + esc(label) + '</span>' +
      '<span class="text-sm font-semibold break-words">' + valueHtml + '</span></div>';
  }
  function profileAttentionRow(count, label, view, filter, bad) {
    return '<button data-action="nav" data-view="' + view + '"' + (filter ? ' data-filter="' + filter + '"' : '') +
      ' class="flex items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-semibold transition hover:-translate-y-0.5" style="background:var(--cream)">' +
      '<span>' + label + '</span>' +
      '<span class="font-display font-bold text-[1.4rem] leading-none tnum ' + (bad && count > 0 ? 't-bad' : 'text-brand-deep') + '">' + count + '</span></button>';
  }
  function profileWeekChart() {
    var data = chartData('day');
    var max = Math.max(1, Math.max.apply(null, data.map(function (d) { return d.count; })));
    var total = data.reduce(function (a, d) { return a + d.count; }, 0);
    return profileCard('This week', plural(total, 'checkout') + ' in the last 7 days',
      '<div class="mt-4 flex items-end gap-2 h-[110px]">' +
      data.map(function (d) {
        var h = d.count === 0 ? '3px' : Math.max(8, Math.round(d.count / max * 80)) + 'px';
        return '<div class="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1.5" title="' + esc(d.sub) + ': ' + plural(d.count, 'checkout') + '">' +
          '<span class="text-[11px] font-semibold text-brand-deep tnum ' + (d.count ? '' : 'opacity-0') + '">' + d.count + '</span>' +
          '<div class="w-full max-w-[26px] rounded-t-md" style="height:' + h + ';background:' + (d.count ? 'var(--brand)' : 'var(--bar-track)') + '"></div>' +
          '<span class="text-[11px] ' + (d.isNow ? 'font-bold text-ink' : 'text-muted') + '">' + d.label + '</span></div>';
      }).join('') + '</div>');
  }
  function viewProfile() {
    var p = profileData();
    var s = stats();
    var lastSignIn = currentUser && currentUser.metadata && currentUser.metadata.lastSignInTime
      ? new Date(currentUser.metadata.lastSignInTime).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
      : '\u2014';
    var qa = function (action, ic, label, view) {
      return '<button class="btn btn-ghost justify-start min-h-[44px]" data-action="' + action + '"' + (view ? ' data-view="' + view + '"' : '') + '>' + icon(ic, 'w-4 h-4') + label + '</button>';
    };

    var avatar = p.photo
      ? '<span class="block w-[88px] h-[88px] rounded-full overflow-hidden border-4 border-card"><img src="' + p.photo + '" alt="" class="w-full h-full object-cover"></span>'
      : '<span class="flex w-[88px] h-[88px] rounded-full items-center justify-center font-display font-bold text-3xl text-white border-4 border-card" style="background:var(--btn-bg)">' + esc(initials(p.name)) + '</span>';

    var identity =
      '<section class="rounded-2xl bg-card border border-line shadow-soft overflow-hidden">' +
      '<div class="h-[110px]" style="background:linear-gradient(120deg,var(--side-from),var(--brand))"></div>' +
      '<div class="px-6 pb-6 -mt-11 flex flex-wrap items-end gap-4">' +
      '<button class="relative shrink-0" data-action="open-edit-profile" aria-label="Change profile picture">' + avatar +
      '<span class="absolute right-0 bottom-0 w-7 h-7 rounded-full bg-card border border-line flex items-center justify-center text-brand shadow-soft">' + icon('pencil', 'w-3.5 h-3.5') + '</span></button>' +
      '<div class="min-w-[200px] flex-1 pt-12">' +
      '<p class="font-display font-bold text-[1.4rem] leading-tight">' + esc(p.name) + '</p>' +
      '<span class="pill mt-1.5 inline-flex" style="color:var(--ok-fg);background:var(--ok-bg);border-color:var(--ok-bd)">Administrator</span></div>' +
      '<button class="btn btn-ghost min-h-[44px]" data-action="open-edit-profile">' + icon('pencil', 'w-4 h-4') + 'Edit profile</button></div></section>';

    var details =
      '<section class="rounded-2xl bg-card border border-line shadow-soft overflow-hidden">' +
      '<div class="px-5 py-4"><h2 class="font-display font-bold text-base text-brand-deep">Account details</h2></div>' +
      '<div class="grid border-t border-line" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">' +
      profileField('Full name', esc(p.name)) + profileField('Role', esc(p.role)) +
      profileField('Email', '<a href="mailto:' + esc(p.email) + '" class="underline underline-offset-2">' + esc(p.email) + '</a>') +
      profileField('Member since', esc(p.memberSince)) + profileField('Last sign-in', esc(lastSignIn)) +
      profileField('Password', 'Managed by Firebase Authentication') +
      '</div></section>';

    var security =
      '<section class="rounded-2xl bg-card border border-line shadow-soft p-5 flex flex-wrap items-center justify-between gap-3">' +
      '<div><h2 class="font-display font-bold text-base text-brand-deep">Security</h2>' +
      '<p class="text-xs text-muted mt-0.5">Reset your password or end this session.</p></div>' +
      '<div class="flex gap-2.5">' +
      '<button class="btn btn-ghost min-h-[44px]" data-action="open-change-password">Reset password</button>' +
      '<button class="btn btn-danger min-h-[44px]" data-action="sign-out">Sign out</button></div></section>';

    var attention = profileCard('Needs your attention', '',
      '<div class="mt-3 grid gap-2.5">' +
      profileAttentionRow(s.pending, 'Pending requests', 'approvals') +
      profileAttentionRow(s.returnPending, 'Return verifications', 'return-verification') +
      profileAttentionRow(s.overdue, 'Overdue returns', 'history', 'overdue', true) + '</div>');

    var quick = profileCard('Quick actions', '',
      '<div class="mt-3.5 grid grid-cols-2 gap-2.5">' +
      qa('open-add', 'plus', 'Add equipment') + qa('open-request', 'plus', 'New request') +
      qa('nav', 'messages', 'Open messages', 'messages') + qa('nav', 'bell', 'Notifications', 'notifications') + '</div>');

    return pageHeader('Profile', 'View and manage your account details.') +
      '<div class="mt-8 max-w-6xl">' +
      '<div class="flex flex-wrap gap-5 items-start">' +
      '<div class="min-w-0 grid gap-5" style="flex:2 1 460px">' + identity + details + security + '</div>' +
      '<div class="min-w-0 grid gap-5" style="flex:1 1 300px">' + attention + profileWeekChart() + quick + '</div>' +
      '</div></div>';
  }

  var VIEWS = { dashboard: viewDashboard, approvals: viewApprovals, 'return-verification': viewReturnVerification, requests: viewRequests, inventory: viewInventory, users: viewUsers, messages: viewMessages, history: viewHistory, walkins: viewWalkIns, notifications: viewNotifications, profile: viewProfile };

  /* ---------- render ---------- */
  function centerScreen(inner) {
    return '<div class="min-h-screen flex items-center justify-center p-6 text-center">' + inner + '</div>';
  }
  function render() {
    if (syncError) {
      app.innerHTML = centerScreen(
        '<div class="max-w-sm"><p class="font-display font-bold text-xl">Can\u2019t reach Firebase</p>' +
        '<p class="text-sm text-muted mt-2">' + esc(syncError.message || 'Check your connection and try again.') + '</p>' +
        '<p class="text-xs text-muted mt-4">If this keeps happening, double-check firebase-config.js and your Firestore security rules.</p></div>');
      return;
    }
    if (!allLoaded()) {
      app.innerHTML = centerScreen('<p class="text-sm text-muted">Connecting to Firebase\u2026</p>');
      return;
    }
    var a = document.activeElement;
    var keep = (a && a.matches && a.matches('input[data-search]'))
      ? { id: a.id, pos: a.selectionStart }
      : (a && a.matches && a.matches('[data-chat-input]'))
        ? { id: a.id, pos: a.selectionStart }
        : (a && a.id === 'walkins-sort')
          ? { id: a.id }
        : null;
    var changed = state.lastView !== state.view;
    var chartKey = state.view === 'dashboard'
      ? state.chartMode + ':' + chartData(state.chartMode).map(function (d) { return d.label + '=' + d.count; }).join('|')
      : null;
    var chartDataChanged = state.view === 'dashboard' && state.lastChartKey !== null && state.lastChartKey !== chartKey;
    var animateChart = state.view === 'dashboard' && (changed || state.chartAnimation || chartDataChanged);
    if (state.view === 'dashboard') state.lastChartKey = chartKey;
    state.chartAnimation = animateChart;
    state.lastView = state.view;
    activeUserActionsMenu = null;
    var pageLayoutClass = state.view === 'messages'
      ? 'flex h-screen flex-col overflow-hidden'
      : 'min-h-full';
    var mainLayoutClass = state.view === 'messages'
      ? 'flex min-h-0 flex-1 flex-col overflow-hidden pb-6'
      : 'pb-28';
    var mainSpacingClass = state.view === 'messages'
      ? 'px-5 sm:px-8 md:px-0 lg:px-12 xl:px-16 pt-8 lg:pt-14'
      : 'px-5 sm:px-8 lg:px-12 xl:px-16 pt-8 lg:pt-14';
    app.innerHTML =
      (state.sidebarOpen ? '<div data-action="toggle-sidebar" class="fixed inset-0 z-30 bg-black/40 lg:hidden"></div>' : '') +
      sidebar() +
      '<div class="lg:pl-[266px] ' + pageLayoutClass + '">' + mobileBar() +
      '<main class="' + (changed ? 'view-enter ' : '') + (animateChart ? 'chart-enter ' : '') + mainSpacingClass + ' ' + mainLayoutClass + ' max-w-[2000px]">' + VIEWS[state.view]() + '</main></div>';
    var chatInput = app.querySelector('[data-chat-input]');
    if (chatInput) resizeChatInput(chatInput);
    var chatMessageList = document.getElementById('chat-message-list');
    if (chatMessageList) chatMessageList.scrollTop = chatMessageList.scrollHeight;
    if (keep && keep.id) {
      var restored = document.getElementById(keep.id);
      if (restored) {
        restored.focus();
        if (typeof keep.pos === 'number' && restored.setSelectionRange) {
          restored.setSelectionRange(keep.pos, keep.pos);
        }
      }
    }
    app.querySelectorAll('.user-actions-mobile').forEach(function (menu) {
      menu.addEventListener('toggle', function () {
        if (menu.open) {
          activeUserActionsMenu = menu;
          positionUserActionsMenu();
        } else if (activeUserActionsMenu === menu) {
          activeUserActionsMenu = null;
        }
      });
    });
    state.chartAnimation = false;
    if (keep) {
      var el = document.getElementById(keep.id);
      if (el) { el.focus(); try { el.setSelectionRange(keep.pos, keep.pos); } catch (e) { /* ignore */ } }
    }
    if (changed) window.scrollTo(0, 0);
  }

  var activeUserActionsMenu = null;
  function positionUserActionsMenu() {
    if (!activeUserActionsMenu || !activeUserActionsMenu.open) return;
    var summary = activeUserActionsMenu.querySelector('summary');
    var panel = activeUserActionsMenu.querySelector('.user-actions-menu');
    if (!summary || !panel) return;
    var anchor = summary.getBoundingClientRect();
    var panelWidth = panel.offsetWidth;
    var panelHeight = panel.offsetHeight;
    var edge = 8;
    var left = Math.max(edge, Math.min(
      anchor.right - panelWidth,
      window.innerWidth - panelWidth - edge
    ));
    var top = anchor.bottom + edge;
    if (top + panelHeight > window.innerHeight - edge) {
      top = Math.max(edge, anchor.top - panelHeight - edge);
    }
    panel.style.left = left + 'px';
    panel.style.top = top + 'px';
  }
  window.addEventListener('resize', positionUserActionsMenu);
  window.addEventListener('scroll', positionUserActionsMenu, true);

  /* ---------- toast ---------- */
  var toastTimer;
  function toast(msg, tone) {
    var el = $('#toast-root');
    var bad = tone === 'bad';
    el.innerHTML = '<div class="pop fixed left-1/2 -translate-x-1/2 z-[60] max-w-[calc(100vw-2rem)] rounded-xl px-4 py-3 text-sm font-medium shadow-2xl flex items-center gap-2" role="status" ' +
      'style="bottom:calc(1.5rem + env(safe-area-inset-bottom,0px));background:' + (bad ? 'var(--bad-fg)' : '#0e4f44') + ';color:#fff">' +
      icon(bad ? 'alert' : 'check', 'w-4 h-4 shrink-0') + '<span>' + esc(msg) + '</span></div>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.innerHTML = ''; }, 3200);
  }

  /* ---------- actions ----------
     Every action writes straight to Firestore. The onSnapshot listeners above
     pick the change up (on THIS device and every other device watching the
     same project) and call render() automatically, so there is no local
     mutate-then-render step any more. */
  function fail(msg) { return function (err) { toast(msg + ': ' + err.message, 'bad'); }; }

  function approve(id) {
    var l = db.loans.find(function (x) { return x.id === id; });
    if (!l || l.status !== 'pending') return;
    var group = loanRequestMembers(l);
    if (group.length > MAX_REQUEST_GROUP_SIZE) {
      toast('This grouped request is too large to approve at once.', 'bad');
      return;
    }
    if (group.some(function (loan) { return loan.status !== 'pending'; })) {
      toast('This grouped request is no longer fully pending.', 'bad');
      return;
    }
    for (var i = 0; i < group.length; i++) {
      var equipment = eqById(group[i].equipmentId);
      if (!equipment) {
        toast(group[i].name + ' is no longer in the inventory.', 'bad');
        return;
      }
      if (equipment.maintenance) {
        toast(equipment.name + ' is in maintenance and cannot be lent.', 'bad');
        return;
      }
      var activeLoan = activeLoanFor(equipment.id);
      if (activeLoan) {
        toast(equipment.name + ' is still on loan until ' + fmt(activeLoan.end) + '. Mark it returned first.', 'bad');
        return;
      }
    }
    var batch = fsdb.batch();
    var updatedAt = Date.now();
    group.forEach(function (loan) {
      var update = {
        status: 'approved',
        updatedAt: updatedAt
      };
      if (!loan.borrowerUid) update.checkedOutAt = updatedAt;
      batch.update(loansCol.doc(loan.id), update);
    });
    batch.commit()
      .then(function () {
        toast(group.length > 1
          ? 'Approved all ' + plural(group.length, 'item') + ' for ' + borrowerName(l) + '.'
          : 'Approved ' + l.name + ' for ' + borrowerName(l) + '.');
        group.forEach(function (loan) { requestImmediateLoanPush(loan.id); });
      })
      .catch(fail('Could not approve the request'));
  }
  function reject(id) {
    var l = db.loans.find(function (x) { return x.id === id; });
    if (!l || l.status !== 'pending') return;
    var group = loanRequestMembers(l);
    if (group.length > MAX_REQUEST_GROUP_SIZE) {
      toast('This grouped request is too large to reject at once.', 'bad');
      return;
    }
    if (group.some(function (loan) { return loan.status !== 'pending'; })) {
      toast('This grouped request is no longer fully pending.', 'bad');
      return;
    }
    var batch = fsdb.batch();
    var updatedAt = Date.now();
    group.forEach(function (loan) {
      batch.update(loansCol.doc(loan.id), {
        status: 'rejected',
        updatedAt: updatedAt
      });
    });
    batch.commit()
      .then(function () {
        toast(group.length > 1
          ? 'Rejected the grouped request from ' + borrowerName(l) + '.'
          : 'Rejected the request from ' + borrowerName(l) + '.');
        group.forEach(function (loan) { requestImmediateLoanPush(loan.id); });
      })
      .catch(fail('Could not reject the request'));
  }
  function approveRequest(id) {
    var r = db.accountRequests.find(function (x) { return x.id === id; });
    if (!r || r.status !== 'pending') return;
    openModal({ type: 'approve-account', id: id });
  }
  function submitApproveRequest(form) {
    var requestId = form.dataset.requestId;
    var r = db.accountRequests.find(function (x) { return x.id === requestId; });
    if (!r || r.status !== 'pending') {
      return formError('This account request is no longer awaiting approval.');
    }
    var submitButton = form.querySelector('button[type=submit]');
    if (submitButton) submitButton.disabled = true;
    var endpoint = String(window.LENDY_APPROVAL_API_URL || '').trim().replace(/\/+$/, '');
    if (!endpoint) {
      if (submitButton) submitButton.disabled = false;
      return formError('The account approval service URL is not configured. Follow FIREBASE_SETUP.md.');
    }
    auth.currentUser.getIdToken()
      .then(function (idToken) {
        return fetch(endpoint + '/approve-account', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + idToken,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ requestId: requestId })
        });
      })
      .then(function (response) {
        return response.json().then(function (body) {
          if (!response.ok) throw new Error(body.error || 'Approval service returned HTTP ' + response.status + '.');
          return body;
        });
      })
      .then(function (result) {
        if (!result.emailSent) throw new Error('The approval service did not confirm the password email.');
        closeModal();
        render();
        toast('Approved the account and emailed a temporary password to ' + r.email + '.');
      })
      .catch(function (err) {
        if (submitButton) submitButton.disabled = false;
        formError('Could not finish approval: ' + err.message);
      });
  }
  function rejectRequest(id) {
    var r = db.accountRequests.find(function (x) { return x.id === id; });
    if (!r || r.status !== 'pending') return;
    var endpoint = String(window.LENDY_APPROVAL_API_URL || '').trim().replace(/\/+$/, '');
    if (!endpoint) {
      toast('The account approval service URL is not configured. Follow FIREBASE_SETUP.md.', 'bad');
      return;
    }
    auth.currentUser.getIdToken()
      .then(function (idToken) {
        return fetch(endpoint + '/reject-account', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + idToken,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ requestId: id })
        });
      })
      .then(function (response) {
        return response.json().then(function (body) {
          if (!response.ok) throw new Error(body.error || 'Approval service returned HTTP ' + response.status + '.');
          return body;
        });
      })
      .then(function (result) {
        if (result.authAccountDeleted === false) {
          toast('Removed the rejected request, but its sign-in account could not be deleted. The email may still be in use.', 'bad');
          return;
        }
        toast('Rejected ' + r.name + '\'s request. The request data was removed, and the email can be used again.');
      })
      .catch(fail('Could not reject the request'));
  }
  function cleanupLegacyRejectedRequests() {
    db.accountRequests.forEach(function (request) {
      if (request.status !== 'rejected' || rejectedCleanupInFlight.has(request.id)) return;
      rejectedCleanupInFlight.add(request.id);
      var endpoint = String(window.LENDY_APPROVAL_API_URL || '').trim().replace(/\/+$/, '');
      if (!endpoint) {
        rejectedCleanupInFlight.delete(request.id);
        toast('The account approval service URL is not configured. Follow FIREBASE_SETUP.md.', 'bad');
        return;
      }
      auth.currentUser.getIdToken()
        .then(function (idToken) {
          return fetch(endpoint + '/reject-account', {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + idToken,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ requestId: request.id })
          });
        })
        .then(function (response) {
          return response.json().then(function (body) {
            if (!response.ok) throw new Error(body.error || 'Approval service returned HTTP ' + response.status + '.');
            return body;
          });
        })
        .then(function (result) {
          if (result.authAccountDeleted === false) {
            toast('Removed an old rejected request but kept its sign-in account because it is linked to an existing account.', 'bad');
          }
        })
        .catch(function (error) {
          toast('Could not remove rejected request data and sign-in account: ' + error.message, 'bad');
        })
        .finally(function () {
          rejectedCleanupInFlight.delete(request.id);
        });
    });
  }
  function setAccountStatus(id, statusValue) {
    var a = db.accounts.find(function (x) { return x.id === id; });
    if (!a) return;
    accountsCol.doc(id).update({ status: statusValue })
      .then(function () { toast(statusValue === 'revoked' ? 'Revoked access for ' + a.name + '.' : 'Restored access for ' + a.name + '.'); })
      .catch(fail('Could not update the account'));
  }
  function requestAccountDeletion(id) {
    var a = db.accounts.find(function (x) { return x.id === id; });
    if (!a) return;
    pendingConfirm = function () { deleteUserAccount(id); };
    openModal({
      type: 'confirm',
      title: 'Permanently delete ' + a.name + '\u2019s account?',
      body: 'This deletes the sign-in account, profile, account requests, and linked borrowing records. Unlinked legacy loans are deleted only when this name belongs to one account; ambiguous records are kept to protect other users\u2019 history. This cannot be undone.',
      label: 'Delete permanently',
      danger: true
    });
  }
  function deleteUserAccount(id) {
    var a = db.accounts.find(function (x) { return x.id === id; });
    if (!a) {
      toast('Could not delete the account: it is no longer available.', 'bad');
      return;
    }
    if (currentUser && currentUser.uid === id) {
      toast('You cannot delete your own admin account.', 'bad');
      return;
    }
    var endpoint = String(window.LENDY_APPROVAL_API_URL || '').trim().replace(/\/+$/, '');
    if (!endpoint) {
      toast('Could not delete the account: the account service URL is not configured.', 'bad');
      return;
    }
    if (!auth.currentUser) {
      toast('Could not delete the account: the admin session has expired. Sign in again.', 'bad');
      return;
    }
    auth.currentUser.getIdToken()
      .then(function (idToken) {
        return fetch(endpoint + '/delete-account', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + idToken,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ accountId: id })
        });
      })
      .then(function (response) {
        return response.json().then(function (body) {
          if (!response.ok) throw new Error(body.error || 'Account service returned HTTP ' + response.status + '.');
          return body;
        });
      })
      .then(function (result) {
        closeModal();
        if (result.ambiguousLegacyLoans) {
          toast('Deleted ' + a.name + '\u2019s account and linked data. ' + result.ambiguousLegacyLoans + ' unlinked legacy loan(s) were kept because the borrower name is shared.');
        } else {
          toast('Deleted ' + a.name + '\u2019s account, sign-in, and linked Firestore data (' + result.deletedLoans + ' loan(s), ' + result.deletedNotifications + ' notification(s), ' + result.deletedDevices + ' device record(s)).');
        }
      })
      .catch(fail('Could not delete the account'));
  }
  function markReturned(id) {
    var l = db.loans.find(function (x) { return x.id === id; });
    if (!l || l.status !== 'approved') return;
    loansCol.doc(id).update({ status: 'returned', returnedOn: today(), updatedAt: Date.now() })
      .then(function () {
        toast(l.name + ' marked as returned.');
        requestImmediateLoanPush(id);
      })
      .catch(fail('Could not mark it returned'));
  }
  function cancelReservation(id) {
    var loan = db.loans.find(function (item) { return item.id === id; });
    if (!loan || loan.status !== 'approved' || loan.checkedOutAt != null) return;
    var duration = reservationDurationText(loan);
    var borrowerUid = String(loan.borrowerUid || '');
    var text = 'Admin canceled your reservation of ' + loan.name + ' for ' + duration +
      '. The item was not checked out.';
    var batch = fsdb.batch();
    batch.update(loansCol.doc(id), {
      status: 'cancelled',
      reservationCancelledAt: Date.now(),
      updatedAt: Date.now()
    });
    if (borrowerUid) {
      batch.set(
        fsdb.collection('accounts').doc(borrowerUid)
          .collection('notifications').doc(id + '_reservation_cancelled'),
        {
          id: id + '_reservation_cancelled',
          loanId: id,
          type: 'reservation_cancelled',
          title: 'Reservation canceled',
          message: text,
          isRead: false,
          pushSent: false,
          timestamp: firebase.firestore.FieldValue.serverTimestamp()
        },
        { merge: true }
      );
    }
    batch.commit().then(function () {
      toast(loan.name + ' reservation cancelled.');
      requestImmediateLoanPush(id);
    }).catch(fail('Could not cancel the reservation'));
  }
  function verifyReturn(id) {
    var loan = db.loans.find(function (item) { return item.id === id; });
    if (!loan || loan.status !== 'return_pending') return;
    loansCol.doc(id).update({
      status: 'returned',
      returnedOn: today(),
      returnVerificationStatus: 'confirmed',
      returnVerifiedAt: Date.now(),
      updatedAt: Date.now()
    }).then(function () {
      toast(loan.name + ' return verified.');
      requestImmediateLoanPush(id);
    }).catch(fail('Could not verify the return'));
  }
  function rejectReturn(id, reason) {
    var loan = db.loans.find(function (item) { return item.id === id; });
    if (!loan || loan.status !== 'return_pending') return;
    loansCol.doc(id).update({
      status: 'approved',
      returnVerificationStatus: 'rejected',
      returnRejectionReason: reason,
      returnRejectionSeen: false,
      returnVerifiedAt: Date.now(),
      updatedAt: Date.now()
    }).then(function () {
      toast(loan.name + ' return was not verified. The borrower can review the reason and resubmit.');
      requestImmediateLoanPush(id);
    }).catch(fail('Could not reject the return verification'));
  }
  function reservationDurationText(loan) {
    if (loan.durationType === 'hours' && loan.startAt && loan.endAt) {
      var hours = Math.ceil((Date.parse(loan.endAt) - Date.parse(loan.startAt)) / 3600000);
      if (Number.isFinite(hours) && hours > 0) {
        return hours + (hours === 1 ? ' hour' : ' hours');
      }
    }
    if (loan.start && loan.end) {
      var start = Date.parse(loan.start + 'T00:00:00Z');
      var end = Date.parse(loan.end + 'T00:00:00Z');
      var days = Math.floor((end - start) / 86400000) + 1;
      if (Number.isFinite(days) && days > 0) {
        return days + (days === 1 ? ' day' : ' days');
      }
    }
    return 'the reserved period';
  }
  function setMaintenance(id, on) {
    var e = eqById(id); if (!e) return;
    if (on && activeLoanFor(id)) { toast('Return ' + e.name + ' before sending it to maintenance.', 'bad'); return; }
    equipmentCol.doc(id).update({ maintenance: on })
      .then(function () { toast(on ? e.name + ' moved to maintenance.' : e.name + ' is back in service.'); })
      .catch(fail('Could not update the item'));
  }
  function deleteItem(id) {
    var e = eqById(id); if (!e || activeLoanFor(id)) return;
    var pendingToReject = Object.create(null);
    db.loans.forEach(function (l) {
      if (l.equipmentId === id && l.status === 'pending') {
        loanRequestMembers(l).forEach(function (member) {
          if (member.status === 'pending') pendingToReject[member.id] = member;
        });
      }
    });
    var rejectedLoans = Object.keys(pendingToReject).map(function (loanId) {
      return pendingToReject[loanId];
    });
    if (rejectedLoans.length > 499) {
      toast('This item has too many pending requests to remove in one operation.', 'bad');
      return;
    }
    var batch = fsdb.batch();
    var updatedAt = Date.now();
    rejectedLoans.forEach(function (loan) {
      batch.update(loansCol.doc(loan.id), {
        status: 'rejected',
        updatedAt: updatedAt
      });
    });
    batch.delete(equipmentCol.doc(id));
    batch.commit()
      .then(function () {
        toast('Removed ' + e.name + ' from the inventory.');
        rejectedLoans.forEach(function (loan) {
          requestImmediateLoanPush(loan.id);
        });
      })
      .catch(fail('Could not remove the item'));
  }

  /* ---------- modals ---------- */
  var modalHead = function (title, sub) {
    return '<div class="flex items-start justify-between gap-4"><div><h2 class="font-display font-bold text-xl xl:text-2xl">' + title + '</h2>' +
      (sub ? '<p class="text-sm text-muted mt-1">' + sub + '</p>' : '') + '</div>' +
      '<button data-action="close-modal" class="w-8 h-8 -mr-2 -mt-1 rounded-lg flex items-center justify-center text-muted hover:bg-tint" aria-label="Close">' + icon('x', 'w-4 h-4') + '</button></div>';
  };

  function borrowerCell(l) {
    var sub = [l.borrowerCourse, l.borrowerIdNumber].filter(Boolean).join(' \u00b7 ');
    return '<span class="min-w-0"><span class="block truncate">' + esc(borrowerName(l)) + '</span>' +
      (sub ? '<span class="block truncate text-[11px] text-muted">' + esc(sub) + '</span>' : '') + '</span>';
  }
  /* Walk-ins = borrowers without an app account: loans made from the admin
     console have no borrowerUid. Grouped by ID number (or name if no ID). */
  function walkInBorrowers() {
    var map = Object.create(null), byName = Object.create(null), list = [];
    var keyFor = function (id, name) { return id ? 'id:' + id.toLowerCase() : 'name:' + normName(name); };
    db.walkIns.forEach(function (r) {
      var name = String(r.name || '').trim();
      if (!name) return;
      var id = String(r.idNumber || '').trim(), key = keyFor(id, name);
      if (map[key]) return;
      var w = map[key] = { key: key, docId: r.id, name: name, role: r.role || '', idNumber: id, course: r.course || '', loans: [], lastStart: '' };
      byName[normName(name)] = w;
      list.push(w);
    });
    db.loans.forEach(function (l) {
      var name = String(l.borrower || '').trim();
      if (l.borrowerUid || !name) return;
      var id = String(l.borrowerIdNumber || '').trim(), key = keyFor(id, name);
      var w = map[key] || (!id && byName[normName(name)]);
      if (!w) { w = map[key] = { key: key, docId: '', name: name, role: '', idNumber: id, course: '', loans: [], lastStart: '' }; list.push(w); }
      w.loans.push(l);
      if (!w.course && l.borrowerCourse) w.course = l.borrowerCourse;
      if (!w.role && l.borrowerRole) w.role = l.borrowerRole;
      var wasBorrowed = (l.status === 'approved' && l.checkedOutAt != null) ||
        l.status === 'return_pending' || l.status === 'returned';
      var borrowedOn = typeof l.checkedOutAt === 'number' ? iso(new Date(l.checkedOutAt)) : l.start;
      if (wasBorrowed && borrowedOn && borrowedOn > w.lastStart) {
        w.lastStart = borrowedOn;
        if (!w.docId) w.name = name;
      }
    });
    return list;
  }
  /* Students pick a Course; Faculty pick a College (same split as the mobile request-account screen). */
  function courseOptionsHtml(role, selected) {
    var faculty = role === 'faculty';
    var list = faculty ? FACULTY_COLLEGE_SHORTCUTS : COURSE_SHORTCUTS;
    var chosen = collegeShortcut(selected);
    return '<option value="" disabled selected hidden>Select ' + (faculty ? 'college' : 'course') + '\u2026</option>' + list.map(function (o) {
      return '<option value="' + esc(o.short) + '"' + (o.short === chosen ? ' selected' : '') + '>' + esc(o.full + ' (' + o.short + ')') + '</option>';
    }).join('');
  }
  function borrowerIdentityFields(p, v, maxIdLength) {
    var role = v && v.role === 'faculty' ? 'faculty' : 'student', faculty = role === 'faculty';
    var radios = ['student', 'faculty'].map(function (r) {
      return '<label class="flex items-center gap-2 text-sm"><input type="radio" name="role" value="' + r + '" class="w-4 h-4" style="accent-color:var(--brand)"' +
        (r === role ? ' checked' : '') + '>' + (r === 'student' ? 'Student' : 'Faculty') + '</label>';
    }).join('');
    return '<div><span class="lbl">Role</span><div class="flex gap-6 mt-1" role="radiogroup" aria-label="Role">' + radios + '</div></div>' +
      '<div><label class="lbl" for="' + p + 'idno" data-idlabel>' + (faculty ? 'Faculty' : 'Student') + ' ID No.</label>' +
      '<input id="' + p + 'idno" name="idNumber" type="text" inputmode="numeric" pattern="[0-9]*" class="field" placeholder="e.g. 20210012" maxlength="' + (maxIdLength || 20) + '" autocomplete="off" value="' + esc(v && v.idNumber || '') + '"></div>' +
      '<div><label class="lbl" for="' + p + 'course" data-courselabel>' + (faculty ? 'College' : 'Course') + '</label>' +
      '<select id="' + p + 'course" name="course" class="field">' + courseOptionsHtml(role, v && v.course) + '</select></div>';
  }
  function applyBorrowerRole(form, role, course) {
    var faculty = role === 'faculty';
    var idl = form.querySelector('[data-idlabel]'), cl = form.querySelector('[data-courselabel]'), sel = form.elements.course;
    if (idl) idl.textContent = (faculty ? 'Faculty' : 'Student') + ' ID No.';
    if (cl) cl.textContent = faculty ? 'College' : 'Course';
    if (sel) sel.innerHTML = courseOptionsHtml(role, course || '');
  }
  function requestWalkInDeletion(key) {
    var borrower = walkInBorrowers().find(function (w) { return w.key === key; });
    if (!borrower) {
      toast('Could not delete the walk-in: borrower is no longer available.', 'bad');
      return;
    }
    var profiles = db.walkIns.filter(function (record) {
      var idNumber = String(record.idNumber || '').trim();
      return borrower.idNumber
        ? idNumber.toLowerCase() === borrower.idNumber.toLowerCase()
        : !idNumber && normName(record.name) === normName(borrower.name);
    });
    pendingConfirm = function () {
      var refs = borrower.loans.map(function (loan) { return loansCol.doc(loan.id); })
        .concat(profiles.map(function (record) { return walkInsCol.doc(record.id); }));
      function deleteBatch(offset) {
        var current = refs.slice(offset, offset + 450);
        if (!current.length) return Promise.resolve();
        var batch = fsdb.batch();
        current.forEach(function (ref) { batch.delete(ref); });
        return batch.commit().then(function () { return deleteBatch(offset + current.length); });
      }
      deleteBatch(0)
        .then(function () {
          toast(borrower.name + ' and ' + plural(borrower.loans.length, 'borrowing record') + ' deleted.');
        })
        .catch(function (err) {
          toast('Could not completely delete ' + borrower.name + ': ' + err.message +
            ' Some records may already have been deleted.', 'bad');
        });
    };
    openModal({
      type: 'confirm',
      title: 'Delete ' + borrower.name + ' and their borrowing history?',
      body: 'This permanently deletes the walk-in details and all ' +
        plural(borrower.loans.length, 'related loan record') + '. This cannot be undone.',
      label: 'Delete walk-in', danger: true
    });
  }
  function knownBorrowers() {
    var seen = Object.create(null), out = [];
    var add = function (name, idNumber, course, role) {
      var key = normName(name);
      if (!key || seen[key]) return;
      seen[key] = true;
      out.push({ name: String(name).trim(), idNumber: idNumber || '', course: course || '', role: role === 'faculty' ? 'faculty' : role === 'student' ? 'student' : '' });
    };
    db.accounts.forEach(function (a) { add(a.name, a.idNumber, collegeShortcut(a.course || a.college), a.role); });
    walkInBorrowers().forEach(function (w) { add(w.name, w.idNumber, collegeShortcut(w.course), w.role); });
    return out.slice(0, 300);
  }
  function selectedWalkInEquipmentIds(form) {
    if (!form || form.dataset.multipleItems !== 'true' || !state.modal) return [];
    if (!Array.isArray(state.modal.selectedEquipmentIds)) state.modal.selectedEquipmentIds = [];
    return state.modal.selectedEquipmentIds;
  }
  function walkInEquipmentRowHtml(id) {
    var equipment = eqById(id);
    var label = equipment
      ? equipment.name + ' (' + equipmentTag(equipment) + ')'
      : 'Unavailable item (' + id + ')';
    var availability = equipment
      ? '<span class="shrink-0">' + pill(itemStatus(equipment)) + '</span>'
      : '<span class="shrink-0 text-xs t-bad">Unavailable</span>';
    return '<div role="listitem" class="flex items-center gap-2 rounded-xl border border-line bg-card px-3 py-2">' +
      '<span class="min-w-0 flex-1 truncate text-sm">' + esc(label) + '</span>' + availability +
      '<button type="button" class="btn btn-ghost btn-sm shrink-0" data-action="remove-walkin-equipment" data-id="' +
      esc(id) + '" aria-label="Remove ' + esc(label) + '">' + icon('x', 'w-3.5 h-3.5') + '</button></div>';
  }
  function updateWalkInEquipmentSelection(form) {
    if (!form || form.dataset.multipleItems !== 'true') return;
    var selectedIds = selectedWalkInEquipmentIds(form);
    var list = form.querySelector('#f-selected-equipment');
    if (list) list.innerHTML = selectedIds.map(walkInEquipmentRowHtml).join('');
    var count = form.querySelector('#f-item-count');
    if (count) {
      var availableCount = db.equipment.filter(function (equipment) {
        return itemStatus(equipment) === 'available' && selectedIds.indexOf(equipment.id) === -1;
      }).length;
      count.textContent = plural(availableCount, 'item') + ' available · ' +
        plural(selectedIds.length, 'item') + ' selected';
    }
  }
  function showRequestEquipmentOptions(input) {
    var list = document.getElementById('f-item-list');
    if (!input || !list) return [];
    var needle = normName(input.value);
    var selectedIds = selectedWalkInEquipmentIds(input.form);
    var matches = db.equipment.filter(function (e) {
      return itemStatus(e) === 'available' && selectedIds.indexOf(e.id) === -1 &&
        (!needle || normName([e.name, equipmentTag(e), e.category, e.brand].join(' ')).indexOf(needle) !== -1);
    });
    list.innerHTML = matches.length
      ? matches.map(function (e, index) {
        return '<button type="button" id="f-item-option-' + index + '" role="option" aria-selected="false" data-action="select-request-equipment" data-id="' + esc(e.id) + '" class="block w-full px-3 py-2 text-left text-sm hover:bg-tint focus:bg-tint focus:outline-none">' +
          esc(e.name) + ' (' + esc(equipmentTag(e)) + ')</button>';
      }).join('')
      : '<div role="option" aria-disabled="true" class="px-3 py-2 text-sm text-muted">No matching equipment</div>';
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    input.removeAttribute('aria-activedescendant');
    input.dataset.activeIndex = '-1';
    var count = document.getElementById('f-item-count');
    if (count) {
      count.textContent = (input.value.trim() ? plural(matches.length, 'match') : plural(matches.length, 'item') + ' available') +
        (input.form && input.form.dataset.multipleItems === 'true'
          ? ' · ' + plural(selectedIds.length, 'item') + ' selected' : '');
    }
    return matches;
  }
  function closeRequestEquipmentOptions() {
    var input = document.getElementById('f-item-search');
    var list = document.getElementById('f-item-list');
    if (input) {
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      input.dataset.activeIndex = '-1';
    }
    if (list) list.hidden = true;
  }
  function selectRequestEquipment(id) {
    var equipment = eqById(id);
    var input = document.getElementById('f-item-search');
    var itemId = document.getElementById('f-item');
    if (!input || !itemId) return;
    if (!equipment || itemStatus(equipment) !== 'available') {
      if (!input.form || input.form.dataset.multipleItems !== 'true') itemId.value = '';
      formError('That item is not available right now. Pick another one.');
      closeRequestEquipmentOptions();
      return;
    }
    if (input.form && input.form.dataset.multipleItems === 'true') {
      var selectedIds = selectedWalkInEquipmentIds(input.form);
      if (selectedIds.indexOf(equipment.id) !== -1) {
        formError('That item is already in the selected list.');
        closeRequestEquipmentOptions();
        return;
      }
      if (selectedIds.length >= MAX_REQUEST_GROUP_SIZE) {
        formError('A grouped request cannot contain more than ' + MAX_REQUEST_GROUP_SIZE + ' items.');
        closeRequestEquipmentOptions();
        return;
      }
      selectedIds.push(equipment.id);
      itemId.value = '';
      input.value = '';
      updateWalkInEquipmentSelection(input.form);
      formError('');
      input.focus();
      closeRequestEquipmentOptions();
      return;
    }
    input.value = equipment.name + ' (' + equipmentTag(equipment) + ')';
    itemId.value = equipment.id;
    input.focus();
    closeRequestEquipmentOptions();
  }
  function viewWalkIns() {
    var q = state.q.walkins.trim().toLowerCase();
    var all = walkInBorrowers();
    var out = function (l) { return (l.status === 'approved' && l.checkedOutAt != null) || l.status === 'return_pending'; };
    var rows = all.filter(function (w) {
      return !q || (w.name + ' ' + w.idNumber + ' ' + w.course).toLowerCase().indexOf(q) !== -1;
    }).sort(function (a, b) {
      if (state.walkInsSort === 'last-newest' || state.walkInsSort === 'last-oldest') {
        var aDate = a.lastStart || '', bDate = b.lastStart || '';
        if (!aDate && bDate) return 1;
        if (aDate && !bDate) return -1;
        var dateOrder = aDate.localeCompare(bDate);
        if (dateOrder) return state.walkInsSort === 'last-newest' ? -dateOrder : dateOrder;
      } else {
        var nameOrder = a.name.localeCompare(b.name);
        if (nameOrder) return state.walkInsSort === 'name-desc' ? -nameOrder : nameOrder;
      }
      return a.name.localeCompare(b.name);
    });
    var itemsOut = all.reduce(function (n, w) { return n + w.loans.filter(out).length; }, 0);
    var cards = [['Walk-in borrowers', all.length], ['Items out now', itemsOut]];
    var C = 'grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_92px_minmax(0,1.2fr)_72px_80px_100px_150px]';
    var table;
    if (rows.length) {
      table = '<div class="overflow-x-auto rounded-2xl shadow-soft"><div class="min-w-[980px] rounded-2xl border border-line bg-card overflow-hidden">' +
        '<div class="grid ' + C + ' gap-3 px-4 py-3 bg-head text-[13px] font-bold"><span>Name</span><span>ID number</span><span>Role</span><span>Course / College</span><span class="text-center">Items out</span><span class="text-center">Borrowed</span><span>Last borrowed</span><span class="text-right">Actions</span></div>' +
        rows.map(function (w) {
          return '<div class="grid ' + C + ' gap-3 px-4 py-3.5 items-center text-[13px] border-t border-line">' +
            '<span class="truncate font-medium">' + esc(w.name) + '</span>' +
            '<span class="truncate tnum">' + esc(w.idNumber || '\u2014') + '</span>' +
            '<span>' + (w.role ? rolePill(w.role) : '<span class="text-muted">\u2014</span>') + '</span>' +
            '<span class="truncate text-muted">' + esc(collegeShortcut(w.course) || '\u2014') + '</span>' +
            '<span class="text-center tnum">' + w.loans.filter(out).length + '</span>' +
            '<span class="text-center tnum">' + w.loans.filter(isCheckout).length + '</span>' +
            '<span class="tnum text-muted">' + (w.lastStart ? fmt(w.lastStart) : '\u2014') + '</span>' +
            '<span class="flex justify-end gap-1.5">' +
            '<button class="btn btn-ghost btn-sm" data-action="walkin-history" data-key="' + esc(w.key) + '">Records</button>' +
            '<button class="btn btn-ghost btn-sm" data-action="delete-walkin" data-key="' + esc(w.key) + '" aria-label="Delete ' + esc(w.name) + ' and borrowing history" title="Delete">' + icon('trash', 'w-3.5 h-3.5') + '</button>' +
            '</span></div>';
        }).join('') + '</div></div>';
    } else if (!all.length) {
      table = emptyState('walkin', 'No walk-in borrowers yet', 'Add a borrower who has no app account, then create their request.',
        '<button class="btn btn-primary" data-action="open-walkin">' + icon('plus', 'w-4 h-4') + 'Add walk-in</button>');
    } else {
      table = emptyState('search', 'No matching borrowers', 'Try another name or ID number.');
    }
    var walkInsBanner = walkInsError
      ? '<div class="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Could not load saved walk-ins: ' +
        esc(walkInsError.message || 'Deploy the updated firestore.rules.') + '</div>' : '';
    return pageHeader('Walk-ins', 'Borrowers without an app account.',
      '<button class="btn btn-primary min-h-[44px]" data-action="open-walkin">' + icon('plus', 'w-4 h-4') + 'Add walk-in</button>') + walkInsBanner +
      '<div class="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">' +
      cards.map(function (c) {
        return '<div class="rounded-2xl bg-card border border-line shadow-soft px-5 py-5">' +
          '<span class="block font-display font-medium text-[2.2rem] leading-none tnum text-brand-deep">' + c[1] + '</span>' +
          '<span class="block mt-2.5 text-sm text-muted">' + c[0] + '</span></div>';
      }).join('') + '</div>' +
      '<div class="mt-6 flex flex-wrap items-center gap-2">' + searchBox('walkins', 'Search name or ID number') +
      '<label class="sr-only" for="walkins-sort">Sort walk-in borrowers</label>' +
      '<select id="walkins-sort" data-action="walkins-sort" class="field" style="width:auto;min-width:190px">' +
      '<option value="name-asc"' + (state.walkInsSort === 'name-asc' ? ' selected' : '') + '>Name: A-Z</option>' +
      '<option value="name-desc"' + (state.walkInsSort === 'name-desc' ? ' selected' : '') + '>Name: Z-A</option>' +
      '<option value="last-newest"' + (state.walkInsSort === 'last-newest' ? ' selected' : '') + '>Last borrowed: newest</option>' +
      '<option value="last-oldest"' + (state.walkInsSort === 'last-oldest' ? ' selected' : '') + '>Last borrowed: oldest</option>' +
      '</select></div>' +
      '<div class="mt-5">' + table + '</div>' +
      '<p class="mt-3 text-xs text-muted">Showing ' + rows.length + ' of ' + all.length + ' walk-in borrowers</p>';
  }

  var WALKIN_HISTORY_PAGE_SIZE = 10;
  function walkInHistoryStatus(loan) {
    return loan.status === 'approved' && loan.checkedOutAt == null
      ? 'reserved' : loanStatus(loan);
  }
  function walkInHistoryActivity(loan) {
    var checkedOutDate = typeof loan.checkedOutAt === 'number'
      ? iso(new Date(loan.checkedOutAt)) : '';
    if (loan.status === 'returned') {
      var returnedDate = loan.returnedOn || loan.end;
      return returnedDate ? 'Returned ' + fmt(returnedDate) : 'Returned';
    }
    if (checkedOutDate) return 'Checked out ' + fmt(checkedOutDate);
    if (loan.status === 'return_pending') return 'Return awaiting verification';
    return loan.start && loan.end ? fmt(loan.start) + ' \u2192 ' + fmt(loan.end) : '';
  }
  function walkInHistorySortTime(loan) {
    if (typeof loan.checkedOutAt === 'number') return loan.checkedOutAt;
    var date = loan.start || loan.returnedOn || loan.end;
    var time = date ? parse(date).getTime() : NaN;
    return isNaN(time) ? Number(loan.updatedAt) || 0 : time;
  }
  function walkInHistoryGroups(m, borrower) {
    var q = String(m.historySearch || '').trim().toLowerCase();
    var statusFilter = m.historyStatus || 'all';
    var byKey = Object.create(null), groups = [];
    borrower.loans.forEach(function (loan) {
      var status = walkInHistoryStatus(loan);
      if (statusFilter !== 'all' && status !== statusFilter) return;
      if (q) {
        var searchable = [
          loan.name, loan.status, LABEL[status], loan.start, loan.end,
          loan.returnedOn, walkInHistoryActivity(loan)
        ].join(' ').toLowerCase();
        if (searchable.indexOf(q) === -1) return;
      }
      var key = loan.requestGroupId
        ? 'group:' + loan.requestGroupId
        : typeof loan.checkedOutAt === 'number'
          ? 'checkout:' + loan.checkedOutAt + ':' + (loan.start || '') + ':' + (loan.end || '')
          : 'loan:' + loan.id;
      var group = byKey[key];
      if (!group) {
        group = byKey[key] = { key: key, loans: [], latest: 0 };
        groups.push(group);
      }
      group.loans.push(loan);
      group.latest = Math.max(group.latest, walkInHistorySortTime(loan));
    });
    groups.forEach(function (group) {
      group.loans.sort(function (a, b) {
        return String(a.name || '').localeCompare(String(b.name || '')) ||
          String(a.id || '').localeCompare(String(b.id || ''));
      });
    });
    return groups.sort(function (a, b) {
      return b.latest - a.latest || b.key.localeCompare(a.key);
    });
  }
  function walkInHistoryGroupHeader(group) {
    var firstLoan = group.loans[0];
    var period = firstLoan.start && firstLoan.end ? loanPeriod(firstLoan) : 'Borrowing activity';
    return '<tr class="border-t border-line"><td colspan="4" class="px-3 py-2.5 bg-head">' +
      '<div class="flex flex-wrap items-center justify-between gap-2">' +
      '<span class="font-semibold">' + esc(period) + '</span>' +
      '<span class="text-xs text-muted">' + plural(group.loans.length, 'item') + '</span>' +
      '</div></td></tr>';
  }
  function walkInHistoryLoanRow(loan) {
    var status = walkInHistoryStatus(loan);
    var activity = walkInHistoryActivity(loan);
    return '<tr class="border-t border-line align-top">' +
      '<td class="px-3 py-2 pl-6 font-medium">' + esc(loan.name || 'Item') + '</td>' +
      '<td class="px-3 py-2"><span class="text-xs text-muted">' + esc(activity || '\u2014') + '</span></td>' +
      '<td class="px-3 py-2">' + pill(status) + '</td>' +
      '<td class="px-3 py-2 text-right">' +
      (loan.status === 'approved' && loan.checkedOutAt != null
        ? '<button class="btn btn-ghost btn-sm" data-action="return" data-id="' + esc(loan.id) + '">' +
          icon('undo', 'w-3.5 h-3.5') + 'Mark returned</button>'
        : '') + '</td></tr>';
  }
  function walkInHistoryResultsHtml(m, borrower) {
    var groups = walkInHistoryGroups(m, borrower);
    var pageCount = Math.max(1, Math.ceil(groups.length / WALKIN_HISTORY_PAGE_SIZE));
    var page = Math.max(0, Math.min(Number(m.historyPage) || 0, pageCount - 1));
    m.historyPage = page;
    var start = page * WALKIN_HISTORY_PAGE_SIZE;
    var visible = groups.slice(start, start + WALKIN_HISTORY_PAGE_SIZE);
    if (!groups.length) {
      return emptyState('search', 'No matching records', 'Try another search or choose a different status.');
    }
    var rows = visible.map(function (group) {
      return walkInHistoryGroupHeader(group) + group.loans.map(walkInHistoryLoanRow).join('');
    }).join('');
    var firstShown = start + 1, lastShown = start + visible.length;
    var matchingItems = groups.reduce(function (count, group) { return count + group.loans.length; }, 0);
    return '<div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">' +
      '<span>Showing ' + firstShown + '\u2013' + lastShown + ' of ' + plural(groups.length, 'transaction') + '</span>' +
      '<span>' + plural(matchingItems, 'matching item') + ' · ' + plural(borrower.loans.length, 'total record') + '</span></div>' +
      '<div class="mt-3 overflow-x-auto rounded-xl border border-line">' +
      '<table class="w-full min-w-[680px] text-left text-sm"><thead class="bg-head text-xs font-bold">' +
      '<tr><th class="px-3 py-3">Equipment</th><th class="px-3 py-3">Borrowing period / activity</th>' +
      '<th class="px-3 py-3">Status</th><th class="px-3 py-3 text-right">Action</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>' +
      '<div class="mt-4 flex items-center justify-between gap-3">' +
      '<button class="btn btn-ghost btn-sm" data-action="walkin-history-page" data-direction="prev"' +
      (page === 0 ? ' disabled' : '') + '>Previous</button>' +
      '<span class="text-xs text-muted">Page ' + (page + 1) + ' of ' + pageCount + '</span>' +
      '<button class="btn btn-ghost btn-sm" data-action="walkin-history-page" data-direction="next"' +
      (page >= pageCount - 1 ? ' disabled' : '') + '>Next</button></div>';
  }
  function updateWalkInHistoryResults() {
    var m = state.modal, target = $('#walkin-history-results');
    if (!m || m.type !== 'walkin-history' || !target) return;
    var borrower = walkInBorrowers().find(function (w) { return w.key === m.key; });
    target.innerHTML = borrower
      ? walkInHistoryResultsHtml(m, borrower)
      : '<p class="text-sm text-muted">This walk-in borrower is no longer available.</p>';
  }
  function walkInHistoryBody(m) {
    var borrower = walkInBorrowers().find(function (w) { return w.key === m.key; });
    if (!borrower) {
      return modalHead('Borrowing records unavailable') +
        '<p class="text-sm text-muted mt-3">This walk-in borrower is no longer available.</p>' +
        '<div class="mt-6 flex justify-end"><button class="btn btn-ghost" data-action="close-modal">Close</button></div>';
    }
    var groups = walkInHistoryGroups({ historySearch: '', historyStatus: 'all' }, borrower);
    var recent = groups.slice(0, 5);
    var selectedGroup = recent.find(function (group) {
      return group.key === m.selectedHistoryGroupKey && group.loans.length > 1;
    });
    var historyCards = recent.map(function (group) {
      var firstLoan = group.loans[0];
      var period = firstLoan.start && firstLoan.end ? loanPeriod(firstLoan) : 'Borrowing activity';
      var isSelected = selectedGroup && selectedGroup.key === group.key;
      var items = group.loans.length === 1
        ? '<div class="mt-3">' + walkInHistoryItemCard(firstLoan) + '</div>'
        : '<div class="mt-3 flex items-center justify-between gap-3">' +
          '<span class="text-sm text-muted">' + plural(group.loans.length, 'item') + ' in this transaction</span>' +
          '<button class="btn btn-ghost btn-sm shrink-0" data-action="walkin-history-see-items" data-key="' +
          esc(group.key) + '" aria-pressed="' + (isSelected ? 'true' : 'false') + '">See items</button></div>';
      return '<section class="rounded-xl border ' + (isSelected ? 'border-brand' : 'border-line') +
        ' p-3"><div class="flex flex-wrap items-center justify-between gap-2">' +
        '<span class="font-medium text-sm">' + esc(period) + '</span>' +
        '<span class="text-xs text-muted">' + plural(group.loans.length, 'item') + '</span></div>' + items + '</section>';
    }).join('');
    var historyContent = selectedGroup
      ? '<div class="grid gap-4 md:grid-cols-2 items-start">' +
        '<div class="max-h-[58vh] space-y-3 overflow-y-auto pr-1">' + historyCards + '</div>' +
        '<div class="max-h-[58vh] overflow-y-auto rounded-xl border border-line p-4">' +
        walkInHistoryDetailsCard(selectedGroup) + '</div></div>'
      : '<div class="space-y-3">' + historyCards + '</div>';
    var history = groups.length
      ? '<div class="mt-4">' + historyContent + '</div>'
      : emptyState('scroll', 'No borrowing records', 'This walk-in borrower has no item requests yet.');
    var fullHistory = m.showAllHistory && groups.length
      ? '<div class="mt-5 flex flex-wrap items-end gap-3">' +
        '<div class="min-w-[200px] flex-1"><label class="sr-only" for="walkin-history-search">Search borrowing records</label>' +
        '<input id="walkin-history-search" data-action="walkin-history-search" type="search" class="field" placeholder="Search item, status, or date" value="' +
        esc(m.historySearch || '') + '" autocomplete="off"></div>' +
        '<div><label class="sr-only" for="walkin-history-filter">Filter by status</label>' +
        '<select id="walkin-history-filter" data-action="walkin-history-filter" class="field" style="width:auto;min-width:190px">' +
        [['all', 'All statuses'], ['reserved', 'Reserved'], ['pending', 'Pending'], ['approved', 'Checked out'], ['overdue', 'Overdue'],
          ['return_pending', 'Return awaiting verification'], ['returned', 'Returned'], ['rejected', 'Rejected'], ['cancelled', 'Cancelled']]
          .map(function (option) {
            return '<option value="' + option[0] + '"' + ((m.historyStatus || 'all') === option[0] ? ' selected' : '') + '>' +
              option[1] + '</option>';
          }).join('') + '</select></div></div>' +
        '<div id="walkin-history-results" class="mt-4">' + walkInHistoryResultsHtml(m, borrower) + '</div>'
      : '';
    return modalHead('Borrowing records', esc(borrower.name) + (borrower.idNumber ? ' \u00b7 ' + esc(borrower.idNumber) : '')) +
      (m.showAllHistory
        ? '<button class="btn btn-ghost btn-sm mt-4" data-action="walkin-history-summary">\u2190 Recent records</button>' + fullHistory
        : '<p class="text-xs text-muted mt-4">Showing ' + recent.length + ' most recent of ' +
          plural(groups.length, 'transaction') + '.</p>' + history +
          (groups.length > 5
            ? '<button class="btn btn-ghost btn-sm mt-4" data-action="walkin-history-view-all">View all ' +
              plural(groups.length, 'transaction') + '</button>'
            : '')) +
      '<div class="mt-5 flex justify-end"><button class="btn btn-ghost" data-action="close-modal">Close</button></div>';
  }

  function walkInHistoryItemCard(loan) {
    var status = walkInHistoryStatus(loan);
    var activity = walkInHistoryActivity(loan);
    return '<div class="flex flex-wrap items-start justify-between gap-3">' +
      '<div class="min-w-0"><p class="font-medium text-sm">' + esc(loan.name || 'Item') + '</p>' +
      (activity ? '<p class="text-xs text-muted mt-1">' + esc(activity) + '</p>' : '') + '</div>' +
      '<div class="flex shrink-0 items-center gap-2">' + pill(status) +
      (loan.status === 'approved' && loan.checkedOutAt != null
        ? '<button class="btn btn-ghost btn-sm" data-action="return" data-id="' + esc(loan.id) + '">' +
          icon('undo', 'w-3.5 h-3.5') + 'Mark returned</button>'
        : '') + '</div></div>';
  }
  function walkInHistoryDetailsCard(group) {
    var firstLoan = group.loans[0];
    var period = firstLoan.start && firstLoan.end ? loanPeriod(firstLoan) : 'Borrowing activity';
    return '<div class="flex items-start justify-between gap-3">' +
      '<div><h3 class="font-semibold">Items in this transaction</h3>' +
      '<p class="mt-1 text-xs text-muted">' + esc(period) + ' · ' + plural(group.loans.length, 'item') + '</p></div>' +
      '<button class="btn btn-ghost btn-sm" data-action="walkin-history-close-items" aria-label="Close item details">Close</button>' +
      '</div><div class="mt-4 divide-y divide-[color:var(--line)]">' +
      group.loans.map(function (loan) {
        return '<div class="py-3 first:pt-0 last:pb-0">' + walkInHistoryItemCard(loan) + '</div>';
      }).join('') + '</div>';
  }

  function requestForm(m, modalTitle, isWalkIn) {
    isWalkIn = !!isWalkIn || !!(m.borrower && m.borrower.key);
    var avail = db.equipment.filter(function (e) { return itemStatus(e) === 'available'; });
    var selectedIds = isWalkIn && Array.isArray(m.selectedEquipmentIds) ? m.selectedEquipmentIds : [];
    if (!avail.length && !selectedIds.length) {
      return modalHead(modalTitle || 'New borrow request') +
        '<p class="text-sm text-muted mt-3">' + (db.equipment.length ? 'Nothing is available to borrow right now. Mark an item returned or bring one back from maintenance.' : 'There is no equipment yet. Add an item first.') + '</p>' +
        '<div class="mt-5 flex justify-end gap-2"><button class="btn btn-ghost" data-action="close-modal">Close</button>' +
        (!db.equipment.length ? '<button class="btn btn-primary" data-action="open-add">Add equipment</button>' : '') + '</div>';
    }
    var t = today();
    var prefilledItem = m.prefill ? eqById(m.prefill) : null;
    var pre = m.borrower || {};
    var addableCount = avail.filter(function (equipment) { return selectedIds.indexOf(equipment.id) === -1; }).length;
    return modalHead(modalTitle || 'New borrow request', 'Requests go to the approval queue unless you approve them now.') +
      '<form data-form="request"' + (isWalkIn ? ' data-walkin-request="true" data-multiple-items="true"' : '') + ' novalidate class="mt-5 grid gap-4">' +
      '<div><label class="lbl" for="f-item-search">Equipment' +
      (isWalkIn ? ' <span class="font-normal">(select one or more)</span>' : '') + '</label>' +
      '<div class="relative"><span class="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none">' + icon('search', 'w-4 h-4') + '</span>' +
      '<input id="f-item-search" name="equipmentName" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="f-item-list" class="field" style="padding-left:2.2rem;padding-right:2.5rem" placeholder="' +
      (isWalkIn ? 'Search and add equipment' : 'Search name, tag or category') + '" autocomplete="off" value="' + esc(prefilledItem ? prefilledItem.name + ' (' + equipmentTag(prefilledItem) + ')' : '') + '">' +
      '<button type="button" data-action="toggle-request-equipment" class="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:bg-tint" aria-label="Show available equipment">' + icon('chevronsupdown', 'w-4 h-4') + '</button>' +
      '<div id="f-item-list" role="listbox"' + (isWalkIn ? ' aria-multiselectable="true"' : '') +
      ' hidden class="absolute left-0 right-0 top-full z-30 mt-1 max-h-48 overflow-y-auto rounded-xl border border-line bg-card shadow-lg"></div></div>' +
      '<input id="f-item" type="hidden" name="equipmentId" value="' + esc(prefilledItem ? prefilledItem.id : '') + '">' +
      (isWalkIn
        ? '<div id="f-selected-equipment" role="list" aria-label="Selected equipment" aria-live="polite" class="mt-2 grid max-h-40 gap-2 overflow-y-auto">' +
          selectedIds.map(walkInEquipmentRowHtml).join('') + '</div>' +
          '<p id="f-item-count" class="text-[11px] text-muted mt-1">' + plural(addableCount, 'item') +
          ' available · ' + plural(selectedIds.length, 'item') + ' selected</p>'
        : '<p id="f-item-count" class="text-[11px] text-muted mt-1">' + plural(avail.length, 'item') + ' available</p>') + '</div>' +
      '<div><label class="lbl" for="f-borrower">Name</label><input id="f-borrower" name="borrower" class="field" placeholder="Student or faculty name" maxlength="60" autocomplete="off" value="' + esc(pre.name || '') + '"></div>' +
      borrowerIdentityFields('f-', pre, isWalkIn ? 8 : 20) +
      '<div class="grid grid-cols-2 gap-3">' +
      '<div><label class="lbl" for="f-start">Borrow from</label><input id="f-start" name="start" type="date" class="field" value="' + t + '" min="' + t + '"></div>' +
      '<div><label class="lbl" for="f-end">Return by</label><input id="f-end" name="end" type="date" class="field" value="' + addDays(t, 3) + '" min="' + t + '" max="' + addDays(t, 14) + '"></div></div>' +
      '<label class="flex items-center gap-2 text-sm"><input type="checkbox" name="instant" class="w-4 h-4" style="accent-color:var(--brand)"> Approve now (walk-up checkout)</label>' +
      '<p id="form-error" class="text-sm t-bad min-h-[1.25rem]" role="alert"></p>' +
      '<div class="flex justify-end gap-2"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Create request</button></div></form>';
  }
  function addForm(item) {
    var editing = !!item;
    var categories = equipmentCategories();
    var itemCategory = String(item && item.category || '').trim();
    var matchingCategory = categories.find(function (category) {
      return normName(category) === normName(itemCategory);
    });
    var knownCategory = !!matchingCategory && matchingCategory !== 'Other';
    var selectedCategory = editing ? (knownCategory ? matchingCategory : 'Other') : 'Computers';
    var imagePreview = item && item.image
      ? '<img src="' + esc(item.image) + '" class="w-full h-full object-cover" alt="">'
      : icon('box', 'w-6 h-6');
    var cropPlaceholder = item && item.image
      ? '<img src="' + esc(item.image) + '" class="equipment-crop-placeholder-image" alt="Current equipment photo">'
      : '<div class="equipment-crop-empty">' + icon('box', 'w-10 h-10') +
        '<p>Select a photo to preview and crop it.</p></div>';
    var imageRequired = !editing || !item.image;
    return modalHead(editing ? 'Edit equipment details' : 'Add equipment',
      editing ? 'Update the equipment information. Its current status will not change.' : 'New items start as available.') +
      '<form data-form="' + (editing ? 'edit-equipment' : 'add') + '"' + (editing ? ' data-id="' + esc(item.id) + '"' : '') + ' novalidate class="equipment-form-layout mt-5 grid gap-5">' +
      '<div class="equipment-form-fields">' +
      '<div><label class="lbl" for="f-name">Name</label><input id="f-name" name="name" class="field" placeholder="e.g. Camera A" maxlength="60" autocomplete="off" value="' + esc(editing ? item.name : '') + '"></div>' +
      '<div><label class="lbl" for="f-brand">Brand <span class="font-normal">(optional)</span></label><input id="f-brand" name="brand" class="field" placeholder="Enter brand if known" maxlength="60" autocomplete="off" value="' + esc(editing ? item.brand : '') + '"></div>' +
      '<div><label class="lbl" for="f-details">Details <span class="font-normal">(optional)</span></label><textarea id="f-details" name="details" class="field" rows="3" maxlength="500" placeholder="Describe the item">' + esc(editing ? item.details : '') + '</textarea></div>' +
      '<div><label class="lbl" for="f-location">Location</label><input id="f-location" name="location" class="field" placeholder="e.g. AV Storage, Room 101" maxlength="80" autocomplete="off" value="' + esc(editing ? item.location : '') + '"></div>' +
      '<div class="grid grid-cols-2 gap-3">' +
      '<div><label class="lbl" for="f-cat">Category</label><select id="f-cat" name="category" class="field">' +
      categories.map(function (category) { return '<option' + (category === selectedCategory ? ' selected' : '') + '>' + esc(category) + '</option>'; }).join('') + '</select>' +
      '<div id="f-custom-category-wrap" class="mt-3"' + (selectedCategory === 'Other' ? '' : ' hidden') + '><label class="lbl" for="f-custom-category">' + (editing ? 'Category name' : 'New category') + '</label>' +
      '<input id="f-custom-category" name="customCategory" class="field" placeholder="Enter category name" maxlength="40" autocomplete="off" value="' + esc(editing && !knownCategory ? item.category : '') + '"></div></div>' +
      '<div><label class="lbl" for="f-tag">Asset tag <span class="font-normal">(optional)</span></label><input id="f-tag" name="tag" class="field" placeholder="Auto-generated" maxlength="16" autocomplete="off" value="' + esc(editing ? equipmentTag(item) : '') + '"></div></div>' +
      '<div><label class="lbl" for="f-image">Photo' + (imageRequired ? ' <span class="text-red-600" aria-hidden="true">*</span><span class="sr-only"> (required)</span>' : '') + '</label>' +
      '<div class="flex items-center gap-3">' +
      '<span id="image-preview" class="shrink-0 w-14 h-14 rounded-xl bg-tint text-brand flex items-center justify-center overflow-hidden">' + imagePreview + '</span>' +
      '<input id="f-image" name="image" type="file" accept="image/*" class="field" style="padding:.5rem .7rem"' + (imageRequired ? ' required' : '') + '></div></div>' +
      '<p id="form-error" class="equipment-form-error text-sm t-bad min-h-[1.25rem]" role="alert"></p>' +
      '<div class="equipment-form-actions flex justify-end gap-2"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">' + (editing ? 'Save details' : 'Add equipment') + '</button></div></div>' +
      '<div class="equipment-crop-column">' +
      '<div id="image-crop-placeholder" class="equipment-crop-placeholder">' + cropPlaceholder + '</div>' +
      '<input id="f-cropped-image" name="croppedImage" type="hidden">' +
      '<input id="f-image-mode" name="imageMode" type="hidden">' +
      '<div id="image-crop-panel" class="equipment-crop-panel rounded-xl border border-line bg-tint p-4" hidden>' +
      '<p class="text-sm font-semibold mb-3">Drag the photo to position it, then adjust the zoom.</p>' +
      '<canvas id="image-crop-canvas" width="512" height="512" aria-label="Image crop preview" style="display:block;width:100%;height:auto;touch-action:none;cursor:move"></canvas>' +
      '<label class="lbl mt-3" for="f-image-zoom">Zoom</label>' +
      '<input id="f-image-zoom" type="range" min="1" max="3" step="0.01" value="1" class="w-full" disabled>' +
      '<div class="mt-3 flex flex-wrap justify-end gap-2">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-action="use-original-image" disabled>Use original</button>' +
      '<button type="button" class="btn btn-primary btn-sm" data-action="apply-image-crop" disabled>Apply crop</button></div></div>' +
      '<div class="mt-3 flex flex-wrap items-center justify-between gap-2">' +
      '<p id="image-crop-status" class="text-xs text-muted">' +
      (editing && item.image ? 'Select Adjust crop to edit this photo.' : 'JPG or PNG. You can crop before saving.') +
      '</p>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-action="adjust-image-crop"' +
      (editing && item.image ? '' : ' hidden') + '>Adjust crop</button></div></div></form>';
  }
  function confirmBody(m) {
    return modalHead(esc(m.title)) + '<p class="text-sm text-muted mt-3">' + esc(m.body) + '</p>' +
      '<div class="mt-6 flex justify-end gap-2"><button class="btn btn-ghost" data-action="close-modal">Cancel</button>' +
      '<button class="btn ' + (m.danger ? 'btn-danger' : 'btn-primary') + '" data-action="confirm-yes">' + esc(m.label) + '</button></div>';
  }
  function approveAccountForm(m) {
    var request = db.accountRequests.find(function (x) { return x.id === m.id; });
    if (!request || request.status !== 'pending') {
      return modalHead('Request unavailable') +
        '<p class="text-sm text-muted mt-3">This account request is no longer awaiting approval.</p>' +
        '<div class="mt-6 flex justify-end"><button class="btn btn-ghost" data-action="close-modal">Close</button></div>';
    }
    return modalHead(
      'Approve account',
      'Are you sure you want to approve this account request?',
    ) +
      '<form data-form="approve-account" data-request-id="' + esc(request.id) + '" novalidate class="mt-5 grid gap-4">' +
      '<p id="form-error" class="text-sm t-bad min-h-[1.25rem]" role="alert"></p>' +
      '<div class="flex justify-end gap-2"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>' +
      '<button type="submit" class="btn btn-primary">Approve</button></div></form>';
  }
  function itemUrl(id) {
    // item.html lives next to index.html, so this works wherever the app is hosted.
    return location.href.replace(/[^/]*$/, '') + 'item.html?id=' + encodeURIComponent(id);
  }
  function qrBody(m) {
    var e = eqById(m.id);
    if (!e) return modalHead('Item not found') + '<p class="text-sm text-muted mt-3">This item may have been removed from the inventory.</p>' +
      '<div class="mt-6 flex justify-end"><button class="btn btn-ghost" data-action="close-modal">Close</button></div>';
    var url = itemUrl(e.id);
    var qrImg = 'https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=' + encodeURIComponent(url);
    return modalHead('QR label', m.justAdded ? e.name + ' was added \u2014 print this and stick it on the item.' : 'Print this and stick it on the item.') +
      '<div class="qr-print mt-4 flex flex-col items-center text-center gap-2 rounded-2xl border border-line p-5">' +
      '<img src="' + qrImg + '" alt="QR code for ' + esc(e.name) + '" class="w-56 h-56 rounded-lg" width="224" height="224">' +
      '<p class="font-display font-bold mt-1">' + esc(e.name) + '</p>' +
      '<p class="text-xs text-muted">Tag: ' + esc(equipmentTag(e)) + '</p></div>' +
      '<div class="mt-5 flex flex-wrap justify-end gap-2">' +
      '<button type="button" class="btn btn-primary" data-action="print-qr">Print label</button></div>';
  }
  function editProfileForm() {
    var p = profileData();
    return modalHead('Edit profile', 'Update how you appear across the admin console.') +
      '<form data-form="edit-profile" novalidate class="mt-5 grid gap-3">' +
      '<div class="flex flex-col items-center gap-2 pb-1">' +
      '<span id="profile-photo-preview" class="shrink-0 w-24 h-24 rounded-full overflow-hidden flex items-center justify-center text-white font-display font-bold text-2xl border border-brand" style="background:var(--btn-bg)">' +
      (p.photo ? '<img src="' + esc(p.photo) + '" alt="" class="w-full h-full object-cover">' : esc(initials(p.name))) + '</span>' +
      '<input id="p-photo" name="photo" type="file" accept="image/*" class="sr-only">' +
      '<label for="p-photo" class="btn btn-ghost btn-sm">Change profile</label>' +
      '<p class="text-[11px] text-muted">JPG or PNG, resized automatically.</p></div>' +
      '<div><label class="lbl" for="p-name">Full name</label><input id="p-name" name="name" class="field" value="' + esc(p.name) + '" maxlength="60" autocomplete="name"></div>' +
      '<div><label class="lbl" for="p-role">Role</label><input id="p-role" class="field" value="' + esc(p.role) + '" readonly></div>' +
      '<div><label class="lbl" for="p-email">Email</label><input id="p-email" name="email" type="email" class="field" value="' + esc(p.email) + '" readonly aria-describedby="p-email-help">' +
      '<p id="p-email-help" class="text-[11px] text-muted mt-1">Managed by Firebase Authentication.</p></div>' +
      '<p id="form-error" class="text-sm t-bad min-h-[1.25rem]" role="alert"></p>' +
      '<div class="flex justify-end gap-2"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">Save changes</button></div></form>';
  }
  function changePasswordBody() {
    return modalHead('Change password') +
      '<p class="text-sm text-muted mt-3">Send a password reset link to ' + esc(currentUser.email || 'your account email') + '.</p>' +
      '<div class="mt-6 flex justify-end gap-2"><button class="btn btn-ghost" data-action="close-modal">Cancel</button><button class="btn btn-primary" data-action="send-password-reset">Send reset link</button></div>';
  }
  function accountBody(m) {
    var a = db.accounts.find(function (x) { return x.id === m.id; });
    if (!a) return modalHead('Account not found') + '<p class="text-sm text-muted mt-3">This account may have already been removed.</p>' +
      '<div class="mt-6 flex justify-end"><button class="btn btn-ghost" data-action="close-modal">Close</button></div>';
    var revoked = a.status === 'revoked';
    return modalHead(a.name, esc(a.email)) +
      '<div class="mt-4 flex flex-wrap items-center gap-2">' + rolePill(a.role) + pill(revoked ? 'revoked' : 'active') + '</div>' +
      '<div class="mt-4 rounded-xl border border-line p-3 flex items-center justify-between">' +
      '<span class="text-xs text-muted">School ID</span><span class="font-display font-bold text-xs">' + esc(a.idNumber || '\u2014') + '</span></div>' +
      '<div class="mt-6 flex flex-wrap justify-end gap-2">' +
      '<button class="btn btn-ghost" data-action="' + (revoked ? 'restore-account' : 'revoke-account') + '" data-id="' + a.id + '">' + (revoked ? 'Restore access' : 'Revoke access') + '</button>' +
      '<button class="btn btn-danger" data-action="delete-user-account" data-id="' + a.id + '">Delete account</button></div>';
  }
  function userDetailBody(m) {
    var a = db.accounts.find(function (x) { return x.id === m.id; });
    if (!a) return modalHead('User not found') + '<p class="text-sm text-muted mt-3">This account may have already been removed.</p>' +
      '<div class="mt-6 flex justify-end"><button class="btn btn-ghost" data-action="close-modal">Close</button></div>';
    var s = userSummary(a);
    var recent = s.loans.slice(0, 3);
    var statCard = function (n, label, tone) {
      return '<div class="rounded-xl border border-line p-3">' +
        '<span class="block font-display font-bold text-2xl leading-none" style="color:var(--' + tone + ')">' + n + '</span>' +
        '<span class="block mt-1.5 text-xs text-muted">' + label + '</span></div>';
    };
    var detailRow = function (label, value) {
      return '<div class="flex items-start justify-between gap-4 border-b border-line py-2.5 last:border-b-0">' +
        '<span class="text-xs text-muted">' + label + '</span><span class="text-right text-sm font-medium break-words">' + esc(value || '\u2014') + '</span></div>';
    };
    var profile = userAvatar(a, 'w-16 h-16', 'text-lg');
    var college = collegeShortcut(a.college || a.course);
    return '<div class="-m-6 mb-5 px-6 py-4 rounded-t-2xl text-white flex items-center gap-3" style="background:var(--btn-bg)">' +
      '<button data-action="close-modal" class="w-7 h-7 -ml-1 rounded-md flex items-center justify-center hover:bg-white/15" aria-label="Back">' + icon('chevronleft', 'w-5 h-5') + '</button>' +
      '<h2 class="font-display font-bold text-lg truncate">' + esc(a.name) + '</h2></div>' +
      '<div class="px-1">' +
      '<div class="flex items-center gap-3"><div class="shrink-0">' + profile + '</div><div class="min-w-0 flex-1"><p class="font-semibold truncate">' + esc(a.name) + '</p><p class="text-xs text-muted break-all">' + esc(a.email || '\u2014') + '</p>' + rolePill(a.role) + '</div>' +
      '<div class="shrink-0 text-right"><span class="block text-[10px] text-muted">ID No.</span><span class="block max-w-[100px] truncate text-xs font-semibold" title="' + esc(a.idNumber || '\u2014') + '">' + esc(a.idNumber || '\u2014') + '</span></div></div>' +
      '<div class="mt-4 rounded-xl border border-line px-3">' +
      detailRow('Gender', a.gender) +
      detailRow('Email', a.email) +
      detailRow('College', college) +
      (a.role === 'faculty' ? '' : detailRow('Year level', a.yearLevel) + detailRow('Block', a.block)) +
      '</div>' +
      '<p class="text-xs font-bold uppercase tracking-wide text-muted mt-5">Recent borrowings</p>' +
      (recent.length
        ? '<div class="mt-2 rounded-xl border border-line divide-y divide-[color:var(--line)] overflow-hidden">' +
          recent.map(function (l) {
            var st = loanStatus(l);
            return '<div class="p-3"><div class="flex items-center justify-between gap-2"><span class="font-medium text-sm truncate">' + esc(l.name) + '</span>' + pill(st) + '</div>' +
              '<p class="text-xs text-muted mt-1">' + (st === 'returned' ? 'Returned ' + fmt(l.returnedOn || l.end) : fmt(l.start) + ' \u2192 ' + fmt(l.end)) + '</p></div>';
          }).join('') + '</div>'
        : '<p class="text-sm text-muted mt-2">No borrowing activity yet.</p>') +
      '<p class="text-xs font-bold uppercase tracking-wide text-muted mt-5">Borrowing summary</p>' +
      '<div class="mt-2 grid grid-cols-2 gap-3">' +
      statCard(s.totalBorrowed, 'Total borrowed', 'ink') + statCard(s.overdue, 'Overdue', 'bad-fg') +
      statCard(s.returned, 'Returned', 'ok-fg') + statCard(s.currentBorrowed, 'Current borrowed', 'warn-fg') +
      '</div></div>';
  }
  function chatImageBody(m) {
    return '<div class="flex items-center justify-between gap-4 mb-4">' +
      '<h2 class="font-display font-bold text-lg">Conversation image</h2>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-action="close-modal" aria-label="Close image">Close</button></div>' +
      '<div class="chat-image-viewer flex items-center justify-center rounded-xl bg-black/90 p-2">' +
      '<img src="' + esc(m.imageData) + '" alt="Full-size chat image" class="max-h-[78vh] max-w-full object-contain"></div>';
  }
  function renderModal() {
    var m = state.modal, root = $('#modal-root');
    if (!m) { root.innerHTML = ''; return; }
    var equipmentModal = m.type === 'add' || m.type === 'edit-equipment';
    var inner = m.type === 'request' ? requestForm(m) : m.type === 'walkin' ? requestForm(m, 'Add walk-in borrower', true) :
      m.type === 'walkin-history' ? walkInHistoryBody(m) : m.type === 'add' ? addForm() : m.type === 'edit-equipment' ?
      (eqById(m.id) ? addForm(eqById(m.id)) : modalHead('Equipment unavailable') + '<p class="text-sm text-muted mt-3">This item may have been removed from the inventory.</p>') : m.type === 'qr' ? qrBody(m) :
      m.type === 'approve-account' ? approveAccountForm(m) :
      m.type === 'edit-profile' ? editProfileForm() : m.type === 'change-password' ? changePasswordBody() :
      m.type === 'account' ? accountBody(m) : m.type === 'user-detail' ? userDetailBody(m) :
      m.type === 'chat-image' ? chatImageBody(m) : confirmBody(m);
    root.innerHTML = '<div data-action="backdrop" class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4" style="padding-bottom:calc(1rem + env(safe-area-inset-bottom,0px))">' +
      '<div role="dialog" aria-modal="true" class="pop w-full ' + (equipmentModal || m.type === 'chat-image' ? 'max-w-5xl' : m.type === 'walkin-history' ? 'max-w-5xl max-h-[85vh]' : m.type === 'edit-profile' ? 'max-w-sm' : 'max-w-md') + ' max-h-full overflow-y-auto rounded-2xl bg-card border border-line p-6 shadow-2xl">' + inner + '</div></div>';
    var requestStart = root.querySelector('#f-start');
    var requestEnd = root.querySelector('#f-end');
    if ((m.type === 'request' || m.type === 'walkin') && requestStart && requestEnd) {
      requestStart.addEventListener('change', function () {
        var startDate = requestStart.value || today();
        requestEnd.min = startDate;
        requestEnd.max = addDays(startDate, 14);
        if (requestStart.value && requestEnd.value < startDate) {
          requestEnd.value = startDate;
        } else if (requestEnd.value > requestEnd.max) {
          requestEnd.value = requestEnd.max;
        }
      });
    }
    var first = root.querySelector('input:not([type=checkbox]):not([type=file]):not([type=hidden]):not([readonly]), select');
    if (first) first.focus(); else { var b = root.querySelector('.btn-primary, .btn-danger'); if (b) b.focus(); }
  }
  function openModal(m) {
    activeEquipmentCrop = null;
    state.modal = m;
    renderModal();
  }
  function closeModal() {
    activeEquipmentCrop = null;
    state.modal = null;
    pendingConfirm = null;
    renderModal();
  }
  function formError(msg) { var el = $('#form-error'); if (el) el.textContent = msg; }

  function submitRequest(form) {
    if (form.dataset.submitting === 'true') return;
    var f = new FormData(form), t = today();
    var isWalkIn = form.dataset.walkinRequest === 'true';
    var equipmentId = String(f.get('equipmentId') || ''), borrower = String(f.get('borrower') || '').trim();
    var start = f.get('start'), end = f.get('end');
    var instantInput = form.querySelector('input[name="instant"]');
    var instant = !!instantInput && instantInput.checked;
    var role = f.get('role') === 'faculty' ? 'faculty' : 'student';
    var idNumber = String(f.get('idNumber') || '').trim(), course = String(f.get('course') || '').trim();
    var typedEquipment = String(f.get('equipmentName') || '').trim();
    var equipmentIds = isWalkIn
      ? selectedWalkInEquipmentIds(form).slice()
      : [equipmentId];
    if (!isWalkIn && !equipmentId && typedEquipment) {
      var matchedEquipment = db.equipment.find(function (e) {
        return itemStatus(e) === 'available' &&
          (e.name + ' (' + equipmentTag(e) + ')').toLowerCase() === typedEquipment.toLowerCase();
      });
      if (matchedEquipment) equipmentIds[0] = matchedEquipment.id;
    }
    if (!equipmentIds.length) return formError('Add at least one available item to the selected list.');
    if (equipmentIds.length > MAX_REQUEST_GROUP_SIZE) {
      return formError('A grouped request cannot contain more than ' + MAX_REQUEST_GROUP_SIZE + ' items.');
    }
    var seenEquipment = Object.create(null);
    for (var itemIndex = 0; itemIndex < equipmentIds.length; itemIndex++) {
      if (!equipmentIds[itemIndex]) {
        return formError(isWalkIn ? 'Add at least one available item to the selected list.' : 'Choose an available item.');
      }
      if (seenEquipment[equipmentIds[itemIndex]]) {
        return formError('Remove duplicate equipment before submitting.');
      }
      seenEquipment[equipmentIds[itemIndex]] = true;
    }
    var equipmentItems = equipmentIds.map(function (id) { return eqById(id); });
    var unavailableItems = [];
    equipmentItems.forEach(function (equipment, index) {
      if (!equipment || itemStatus(equipment) !== 'available') {
        unavailableItems.push({
          name: equipment ? equipment.name : equipmentIds[index]
        });
      }
    });
    if (unavailableItems.length) {
      var unavailableNames = unavailableItems.slice(0, 3).map(function (equipment) { return equipment.name; });
      var moreUnavailable = unavailableItems.length > unavailableNames.length
        ? ' and ' + (unavailableItems.length - unavailableNames.length) + ' more' : '';
      return formError(unavailableNames.join(', ') + moreUnavailable +
        ' ' + (unavailableItems.length === 1 ? 'is' : 'are') + ' no longer available. Remove them or choose other items.');
    }
    if (!borrower) return formError("Enter the borrower's name.");
    if (!idNumber) return formError('Enter the ' + role + ' ID number.');
    if (!/^[0-9]+$/.test(idNumber)) return formError('The ' + role + ' ID number must contain numbers only.');
    if (isWalkIn && idNumber.length > 8) return formError('The ' + role + ' ID number must be 8 characters or fewer.');
    if (isWalkIn && db.accounts.some(function (account) {
      return String(account.idNumber || '').trim() === idNumber;
    })) return formError('That ID belongs to a registered user. Use New borrow request instead.');
    if (!course) return formError(role === 'faculty' ? 'Choose the faculty college.' : 'Choose the student course.');
    if (!start || !end) return formError('Choose both a borrow date and a return date.');
    if (start < t) return formError('The borrow date cannot be in the past.');
    if (end < start) return formError('The return date must be on or after the borrow date.');
    if (diffDays(end, start) > 14) return formError('The maximum borrowing period is 14 days.');
    var requestGroupId = equipmentItems.length > 1 ? loansCol.doc().id : '';
    var now = Date.now();
    var batch = fsdb.batch();
    equipmentItems.forEach(function (equipment) {
      var ref = loansCol.doc();
      var loan = {
        id: ref.id,
        equipmentId: equipment.id,
        name: equipment.name,
        borrower: borrower,
        borrowerRole: role,
        borrowerIdNumber: idNumber,
        borrowerCourse: course,
        start: start,
        end: end,
        status: instant ? 'approved' : 'pending',
        checkedOutAt: instant ? now : null,
        returnedOn: null,
        updatedAt: now
      };
      if (requestGroupId) loan.requestGroupId = requestGroupId;
      batch.set(ref, loan);
    });
    var submitButton = form.querySelector('button[type="submit"]');
    form.dataset.submitting = 'true';
    if (submitButton) submitButton.disabled = true;
    batch.commit()
      .then(function () {
        closeModal();
        var itemLabel = equipmentItems.length === 1
          ? equipmentItems[0].name : plural(equipmentItems.length, 'item');
        toast(instant
          ? itemLabel + ' checked out to ' + borrower + '.'
          : 'Request for ' + itemLabel + ' sent to the approval queue.');
      })
      .catch(function (err) {
        form.dataset.submitting = 'false';
        if (submitButton) submitButton.disabled = false;
        formError('Could not save: ' + err.message);
      });
  }
  /* Shrinks a picked photo to a small JPEG data URI so it fits comfortably
     inside a Firestore document (1 MiB limit per doc). Good enough for a
     thumbnail-sized equipment photo; not meant for full-resolution storage. */
  function compressImage(source, maxDim, quality) {
    return new Promise(function (resolve, reject) {
      if (!source) { resolve(null); return; }
      function compressDataUrl(dataUrl) {
        var img = new Image();
        img.onerror = function () { reject(new Error('Could not read that photo.')); };
        img.onload = function () {
          var scale = Math.min(1, (maxDim || 480) / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          var context = canvas.getContext('2d');
          if (!context) { reject(new Error('Could not process that photo.')); return; }
          context.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality || 0.72));
        };
        img.src = dataUrl;
      }

      if (typeof source === 'string') {
        compressDataUrl(source);
        return;
      }
      if (!/^image\//.test(source.type)) {
        reject(new Error('That file is not an image.'));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Could not read that photo.')); };
      reader.onload = function () { compressDataUrl(reader.result); };
      reader.readAsDataURL(source);
    });
  }

  function cropImageMetrics(crop) {
    var scale = Math.max(
      crop.canvas.width / crop.image.width,
      crop.canvas.height / crop.image.height
    ) * crop.zoom;
    var width = crop.image.width * scale;
    var height = crop.image.height * scale;
    var centeredLeft = (crop.canvas.width - width) / 2;
    var centeredTop = (crop.canvas.height - height) / 2;
    var left = Math.max(crop.canvas.width - width, Math.min(0, centeredLeft + crop.offsetX));
    var top = Math.max(crop.canvas.height - height, Math.min(0, centeredTop + crop.offsetY));
    crop.offsetX = left - centeredLeft;
    crop.offsetY = top - centeredTop;
    crop.scale = scale;
    crop.left = left;
    crop.top = top;
    crop.drawWidth = width;
    crop.drawHeight = height;
    return crop;
  }

  function drawEquipmentCrop(crop) {
    var context = crop.canvas.getContext('2d');
    if (!context) {
      formError('Could not prepare the crop preview.');
      return;
    }
    cropImageMetrics(crop);
    context.clearRect(0, 0, crop.canvas.width, crop.canvas.height);
    context.drawImage(
      crop.image,
      crop.left,
      crop.top,
      crop.drawWidth,
      crop.drawHeight
    );
  }

  function invalidateEquipmentCrop(crop) {
    crop.form.elements.imageMode.value = '';
    crop.form.elements.croppedImage.value = '';
    var status = crop.form.querySelector('#image-crop-status');
    if (status) status.textContent = 'Apply the crop or use the original image.';
  }

  function resetEquipmentCropUI(form) {
    activeEquipmentCrop = null;
    form.elements.imageMode.value = '';
    form.elements.croppedImage.value = '';
    var panel = form.querySelector('#image-crop-panel');
    var placeholder = form.querySelector('#image-crop-placeholder');
    var zoomInput = form.querySelector('#f-image-zoom');
    var applyCropButton = form.querySelector('[data-action="apply-image-crop"]');
    var originalImageButton = form.querySelector('[data-action="use-original-image"]');
    var adjustCropButton = form.querySelector('[data-action="adjust-image-crop"]');
    if (panel) panel.hidden = true;
    if (zoomInput) zoomInput.disabled = true;
    if (applyCropButton) applyCropButton.disabled = true;
    if (originalImageButton) originalImageButton.disabled = true;
    if (adjustCropButton) adjustCropButton.hidden = true;
  }

  function createEquipmentCropSession(form) {
    return {
      form: form,
      image: new Image(),
      originalData: '',
      canvas: form.querySelector('#image-crop-canvas'),
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      dragging: null,
    };
  }

  function loadEquipmentCropSource(crop, dataUrl) {
    if (activeEquipmentCrop !== crop) return;
    crop.originalData = dataUrl;
    var form = crop.form;
    var preview = form.querySelector('#image-preview');
    if (preview) {
      preview.innerHTML = '<img src="' + esc(crop.originalData) +
        '" class="w-full h-full object-cover" alt="">';
    }
    crop.image.onerror = function () {
      if (activeEquipmentCrop === crop) formError('Could not read that photo.');
    };
    crop.image.onload = function () {
      if (activeEquipmentCrop !== crop) return;
      var panel = form.querySelector('#image-crop-panel');
      var zoom = form.querySelector('#f-image-zoom');
      var applyButton = form.querySelector('[data-action="apply-image-crop"]');
      var originalButton = form.querySelector('[data-action="use-original-image"]');
      if (!crop.canvas || !panel || !zoom || !applyButton || !originalButton) {
        formError('Could not open the crop editor.');
        return;
      }
      crop.canvas.onpointerdown = function (event) {
        crop.dragging = { x: event.clientX, y: event.clientY };
        if (crop.canvas.setPointerCapture) crop.canvas.setPointerCapture(event.pointerId);
      };
      crop.canvas.onpointermove = function (event) {
        if (!crop.dragging || activeEquipmentCrop !== crop) return;
        var bounds = crop.canvas.getBoundingClientRect();
        var scaleX = crop.canvas.width / bounds.width;
        var scaleY = crop.canvas.height / bounds.height;
        crop.offsetX += (event.clientX - crop.dragging.x) * scaleX;
        crop.offsetY += (event.clientY - crop.dragging.y) * scaleY;
        crop.dragging = { x: event.clientX, y: event.clientY };
        invalidateEquipmentCrop(crop);
        drawEquipmentCrop(crop);
      };
      crop.canvas.onpointerup = function () { crop.dragging = null; };
      crop.canvas.onpointercancel = function () { crop.dragging = null; };
      crop.zoom = 1;
      crop.offsetX = 0;
      crop.offsetY = 0;
      zoom.value = '1';
      zoom.disabled = false;
      applyButton.disabled = false;
      originalButton.disabled = false;
      panel.hidden = false;
      var imagePlaceholder = form.querySelector('#image-crop-placeholder');
      if (imagePlaceholder) imagePlaceholder.hidden = true;
      drawEquipmentCrop(crop);
      formError('');
    };
    crop.image.src = crop.originalData;
  }

  function startEquipmentCrop(file, form) {
    if (!file) return;
    resetEquipmentCropUI(form);
    if (!/^image\//.test(file.type)) {
      formError('Choose a valid image file.');
      form.elements.image.value = '';
      var existingItem = form.dataset.id ? eqById(form.dataset.id) : null;
      var preview = form.querySelector('#image-preview');
      var status = form.querySelector('#image-crop-status');
      var adjustCropButton = form.querySelector('[data-action="adjust-image-crop"]');
      if (preview) {
        preview.innerHTML = existingItem && existingItem.image
          ? '<img src="' + esc(existingItem.image) + '" class="w-full h-full object-cover" alt="">'
          : icon('box', 'w-6 h-6');
      }
      if (placeholder) {
        placeholder.innerHTML = existingItem && existingItem.image
          ? '<img src="' + esc(existingItem.image) + '" class="equipment-crop-placeholder-image" alt="Current equipment photo">'
          : '<div class="equipment-crop-empty">' + icon('box', 'w-10 h-10') +
            '<p>Select a photo to preview and crop it.</p></div>';
        placeholder.hidden = false;
      }
      if (status && existingItem && existingItem.image) {
        status.textContent = 'Select Adjust crop to edit this photo.';
      }
      if (adjustCropButton) adjustCropButton.hidden = !(existingItem && existingItem.image);
      return;
    }

    var crop = createEquipmentCropSession(form);
    activeEquipmentCrop = crop;
    var status = form.querySelector('#image-crop-status');
    if (status) status.textContent = 'Preparing crop preview...';

    var reader = new FileReader();
    reader.onerror = function () {
      if (activeEquipmentCrop === crop) formError('Could not read that photo.');
    };
    reader.onload = function () {
      if (activeEquipmentCrop !== crop || typeof reader.result !== 'string') return;
      loadEquipmentCropSource(crop, reader.result);
    };
    reader.readAsDataURL(file);
  }

  function startExistingEquipmentCrop(form) {
    var item = eqById(form.dataset.id);
    if (!item || !item.image) {
      formError('Choose a photo before adjusting the crop.');
      return;
    }
    resetEquipmentCropUI(form);
    var crop = createEquipmentCropSession(form);
    activeEquipmentCrop = crop;
    var status = form.querySelector('#image-crop-status');
    if (status) status.textContent = 'Preparing crop preview...';
    loadEquipmentCropSource(crop, item.image);
  }

  function setEquipmentCropZoom(value) {
    var crop = activeEquipmentCrop;
    if (!crop || !crop.image.complete || !crop.canvas) return;
    var oldWidth = crop.drawWidth || crop.image.width;
    var oldHeight = crop.drawHeight || crop.image.height;
    var focalX = (crop.canvas.width / 2 - crop.left) / oldWidth;
    var focalY = (crop.canvas.height / 2 - crop.top) / oldHeight;
    crop.zoom = Math.max(1, Math.min(3, value));
    var scale = Math.max(
      crop.canvas.width / crop.image.width,
      crop.canvas.height / crop.image.height
    ) * crop.zoom;
    var width = crop.image.width * scale;
    var height = crop.image.height * scale;
    crop.offsetX = crop.canvas.width / 2 - focalX * width -
      (crop.canvas.width - width) / 2;
    crop.offsetY = crop.canvas.height / 2 - focalY * height -
      (crop.canvas.height - height) / 2;
    invalidateEquipmentCrop(crop);
    drawEquipmentCrop(crop);
  }

  function applyEquipmentCrop() {
    var crop = activeEquipmentCrop;
    if (!crop || !crop.image.complete) return;
    cropImageMetrics(crop);
    var output = document.createElement('canvas');
    output.width = 512;
    output.height = 512;
    var context = output.getContext('2d');
    if (!context) {
      formError('Could not create the cropped photo.');
      return;
    }
    var sourceX = -crop.left / crop.scale;
    var sourceY = -crop.top / crop.scale;
    var sourceSize = crop.canvas.width / crop.scale;
    context.drawImage(
      crop.image,
      sourceX,
      sourceY,
      sourceSize,
      sourceSize,
      0,
      0,
      output.width,
      output.height
    );
    crop.form.elements.croppedImage.value = output.toDataURL('image/jpeg', 0.9);
    crop.form.elements.imageMode.value = 'cropped';
    var preview = crop.form.querySelector('#image-preview');
    if (preview) {
      preview.innerHTML = '<img src="' + esc(crop.form.elements.croppedImage.value) +
        '" class="w-full h-full object-cover" alt="">';
    }
    crop.form.querySelector('#image-crop-status').textContent = 'Crop applied.';
    formError('');
  }

  function useOriginalEquipmentImage() {
    var crop = activeEquipmentCrop;
    if (!crop) return;
    crop.form.elements.croppedImage.value = '';
    crop.form.elements.imageMode.value = 'original';
    var preview = crop.form.querySelector('#image-preview');
    if (preview) {
      preview.innerHTML = '<img src="' + esc(crop.originalData) +
        '" class="w-full h-full object-cover" alt="">';
    }
    var placeholder = crop.form.querySelector('#image-crop-placeholder');
    if (placeholder) {
      placeholder.innerHTML = '<img src="' + esc(crop.originalData) +
        '" class="equipment-crop-placeholder-image" alt="Selected equipment photo">';
      placeholder.hidden = false;
    }
    crop.form.querySelector('#image-crop-panel').hidden = true;
    crop.form.querySelector('#image-crop-status').textContent = 'Using the original image.';
    crop.form.querySelector('[data-action="adjust-image-crop"]').hidden = false;
    formError('');
  }

  function submitAdd(form) {
    var f = new FormData(form);
    var name = String(f.get('name') || '').trim(), catRaw = String(f.get('category') || '');
    if (!name) return formError('Give the item a name.');
    name = name.charAt(0).toLocaleUpperCase() + name.slice(1);
    var brand = String(f.get('brand') || '').trim();
    var details = String(f.get('details') || '').trim();
    var location = String(f.get('location') || '').trim();
    if (!location) return formError('Enter the item location.');
    var cat = catRaw === 'Other' ? String(f.get('customCategory') || '').trim() : catRaw;
    if (!cat) return formError('Enter a name for the new category.');
    var file = form.elements.image && form.elements.image.files[0];
    if (!file) return formError('Add an item photo before saving.');
    if (!/^image\//.test(file.type)) return formError('Choose a valid image file.');
    var imageMode = form.elements.imageMode.value;
    if (!imageMode) return formError('Apply the crop or choose to use the original image.');
    var submitBtn = form.querySelector('button[type=submit]');
    if (submitBtn) submitBtn.disabled = true;
    compressImage(
      imageMode === 'cropped' ? form.elements.croppedImage.value : file
    )
      .then(function (imageData) {
        var ref = equipmentCol.doc();
        var tag = String(f.get('tag') || '').trim().toUpperCase() || equipmentTag({ id: ref.id, category: cat });
        return ref.set({ id: ref.id, name: name, category: cat, tag: tag, brand: brand, details: details, location: location, maintenance: false, image: imageData || null }).then(function () { return ref.id; });
      })
      .then(function (newId) {
        toast('Added ' + name + ' to the inventory.');
        openModal({ type: 'qr', id: newId, justAdded: true }); // show its unique QR label right away, ready to print
      })
      .catch(function (err) {
        if (submitBtn) submitBtn.disabled = false;
        formError(err.message);
      });
  }

  function submitEditEquipment(form) {
    var item = eqById(form.dataset.id);
    if (!item) {
      closeModal();
      toast('This equipment is no longer in the inventory.', 'bad');
      return;
    }
    var f = new FormData(form);
    var name = String(f.get('name') || '').trim(), catRaw = String(f.get('category') || '');
    if (!name) return formError('Give the item a name.');
    name = name.charAt(0).toLocaleUpperCase() + name.slice(1);
    var brand = String(f.get('brand') || '').trim();
    var details = String(f.get('details') || '').trim();
    var location = String(f.get('location') || '').trim();
    if (!location) return formError('Enter the item location.');
    var cat = catRaw === 'Other' ? String(f.get('customCategory') || '').trim() : catRaw;
    if (!cat) return formError('Enter a name for the category.');
    var file = form.elements.image && form.elements.image.files[0];
    if (!file && !item.image) return formError('Add an item photo before saving.');
    var imageMode = form.elements.imageMode.value;
    var cropSessionActive = activeEquipmentCrop && activeEquipmentCrop.form === form;
    if ((file || cropSessionActive) && !imageMode) {
      return formError('Apply the crop or choose to use the original image.');
    }
    var submitBtn = form.querySelector('button[type=submit]');
    if (submitBtn) submitBtn.disabled = true;
    var imageSource = imageMode === 'cropped'
      ? form.elements.croppedImage.value
      : file;
    compressImage(imageSource)
      .then(function (imageData) {
        var tag = String(f.get('tag') || '').trim().toUpperCase() || equipmentTag({ id: item.id, category: cat });
        return equipmentCol.doc(item.id).update({
          name: name,
          category: cat,
          tag: tag,
          brand: brand,
          details: details,
          location: location,
          image: imageData || item.image || null
        });
      })
      .then(function () {
        closeModal();
        toast('Updated ' + name + ' details.');
      })
      .catch(function (err) {
        if (submitBtn) submitBtn.disabled = false;
        formError('Could not save: ' + err.message);
      });
  }

  function submitEditProfile(form) {
    var f = new FormData(form);
    var name = String(f.get('name') || '').trim();
    if (!name) return formError('Enter your name.');
    var current = profileData();
    var file = form.elements.photo && form.elements.photo.files[0];
    var submitBtn = form.querySelector('button[type=submit]');
    if (submitBtn) submitBtn.disabled = true;
    compressImage(file, 240, 0.8)
      .then(function (photoData) {
        return profileDoc.set({ name: name, photo: photoData || current.photo || null });
      })
      .then(function () { closeModal(); toast('Profile updated.'); })
      .catch(function (err) {
        if (submitBtn) submitBtn.disabled = false;
        formError(err.message);
      });
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (ev) {
    if (activeUserActionsMenu && !activeUserActionsMenu.contains(ev.target)) {
      activeUserActionsMenu.open = false;
      activeUserActionsMenu = null;
    }
    if (!ev.target.closest('#f-item-search, #f-item-list, [data-action="toggle-request-equipment"]')) {
      closeRequestEquipmentOptions();
    }
    var el = ev.target.closest('[data-action]');
    if (!el) return;
    var a = el.dataset.action, id = el.dataset.id;
    var mobileActions = el.closest('.user-actions-mobile');
    if (mobileActions && a !== 'user-actions-toggle') mobileActions.open = false;
    switch (a) {
      case 'user-actions-toggle': break;
      case 'toggle-request-equipment':
        var equipmentInput = document.getElementById('f-item-search');
        if (equipmentInput && equipmentInput.getAttribute('aria-expanded') === 'true') {
          closeRequestEquipmentOptions();
        } else if (equipmentInput) {
          equipmentInput.focus();
          showRequestEquipmentOptions(equipmentInput);
        }
        break;
      case 'select-request-equipment':
        selectRequestEquipment(id);
        break;
      case 'remove-walkin-equipment':
        var walkInRequestForm = el.closest('form[data-multiple-items="true"]');
        if (walkInRequestForm && state.modal && Array.isArray(state.modal.selectedEquipmentIds)) {
          state.modal.selectedEquipmentIds = state.modal.selectedEquipmentIds.filter(function (equipmentId) {
            return equipmentId !== id;
          });
          updateWalkInEquipmentSelection(walkInRequestForm);
          formError('');
          var equipmentSearch = document.getElementById('f-item-search');
          if (equipmentSearch) equipmentSearch.focus();
        }
        break;
      case 'nav':
        if (state.view === 'notifications' && el.dataset.view !== 'notifications') {
          markAdminNotificationsRead();
        }
        state.view = el.dataset.view; state.sidebarOpen = false;
        var chatUserId = el.dataset.chatUserId;
        if (state.view === 'messages' && chatUserId &&
            db.accounts.some(function (account) { return account.id === chatUserId; })) {
          selectChatUser(chatUserId);
          break;
        }
        if (state.view === 'messages' && state.chatUserId) markChatRead(state.chatUserId);
        if (state.view === 'history') { state.filter.history = el.dataset.filter || 'all'; state.q.history = ''; }
        if (state.view === 'inventory') { state.filter.inventory = 'all'; state.filter.inventoryCategory = 'all'; state.q.inventory = ''; }
        if (state.view === 'users') { state.filter.usersRole = 'all'; state.filter.usersCourse = 'all'; state.q.users = ''; }
        if (state.view === 'walkins') state.q.walkins = '';
        render(); break;
      case 'select-chat':
        selectChatUser(id); break;
      case 'preview-chat-image':
        var imageMessage = state.chatMessages.find(function (message) {
          return message.id === id;
        });
        if (imageMessage && typeof imageMessage.imageData === 'string' &&
            imageMessage.imageData.length <= 600000 &&
            /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(imageMessage.imageData)) {
          openModal({ type: 'chat-image', imageData: imageMessage.imageData });
        } else {
          toast('This conversation image is unavailable.', 'bad');
        }
        break;
      case 'back-chat-list':
        if (chatMessagesUnsubscribe) chatMessagesUnsubscribe();
        chatMessagesUnsubscribe = null;
        state.chatUserId = null;
        state.chatMessages = [];
        state.chatError = null;
        state.chatDraft = '';
        render();
        break;
      case 'delete-conversation':
        requestConversationDeletion(id); break;
      case 'toggle-sidebar': state.sidebarOpen = !state.sidebarOpen; render(); break;
      case 'chart-mode':
        if (state.chartMode !== el.dataset.mode) {
          state.chartMode = el.dataset.mode;
          state.chartAnimation = true;
          render();
        }
        break;
      case 'apply-image-crop': applyEquipmentCrop(); break;
      case 'use-original-image': useOriginalEquipmentImage(); break;
      case 'adjust-image-crop':
        var cropForm = el.closest('form');
        if (activeEquipmentCrop && activeEquipmentCrop.form === cropForm) {
          cropForm.querySelector('#image-crop-panel').hidden = false;
          cropForm.querySelector('#image-crop-placeholder').hidden = true;
          cropForm.querySelector('[data-action="adjust-image-crop"]').hidden = true;
        } else if (cropForm) {
          startExistingEquipmentCrop(cropForm);
        }
        break;
      case 'inv-filter': state.filter.inventory = el.dataset.value; render(); break;
      case 'hist-filter': state.filter.history = el.dataset.value; render(); break;
      case 'approve': approve(id); break;
      case 'reject': reject(id); break;
      case 'cancel-reservation': cancelReservation(id); break;
      case 'approve-request': approveRequest(id); break;
      case 'reject-request': rejectRequest(id); break;
      case 'open-account': openModal({ type: 'account', id: id }); break;
      case 'users-role': state.filter.usersRole = el.dataset.value; render(); break;
      case 'open-user': openModal({ type: 'user-detail', id: id }); break;
      case 'revoke-account': setAccountStatus(id, 'revoked'); closeModal(); break;
      case 'restore-account': setAccountStatus(id, 'active'); closeModal(); break;
      case 'reset-user-password':
        var account = db.accounts.find(function (x) { return x.id === id; });
        if (!account || !account.email) {
          toast('Could not send the password reset email: account email is unavailable.', 'bad');
          break;
        }
        auth.sendPasswordResetEmail(account.email)
          .then(function () { toast('Password reset email sent to ' + account.email + '.'); })
          .catch(fail('Could not send the password reset email'));
        break;
      case 'delete-user-account':
      case 'remove-account':
        requestAccountDeletion(id);
        break;
      case 'return': markReturned(id); break;
      case 'verify-return': verifyReturn(id); break;
      case 'reject-return':
        var reasonInput = $('[data-rejection-reason="' + id + '"]');
        var reason = reasonInput ? reasonInput.value.trim() : '';
        if (!reason) {
          toast('Enter a reason so the borrower knows why the return was not verified.', 'bad');
          if (reasonInput) reasonInput.focus();
          break;
        }
        rejectReturn(id, reason);
        break;
      case 'maintenance-on': setMaintenance(id, true); break;
      case 'maintenance-off': setMaintenance(id, false); break;
      case 'edit-equipment':
        var equipment = eqById(id);
        if (equipment) openModal({ type: 'edit-equipment', id: id });
        break;
      case 'delete-item':
        var e = eqById(id); if (!e) break;
        pendingConfirm = function () { deleteItem(id); };
        openModal({ type: 'confirm', title: 'Remove ' + e.name + '?', body: 'It will leave the inventory and any pending requests for it will be rejected. Past borrows stay in the history.', label: 'Remove item', danger: true });
        break;
      case 'open-request': openModal({ type: 'request', prefill: id }); break;
      case 'open-add': openModal({ type: 'add' }); break;
      case 'open-walkin': openModal({ type: 'walkin' }); break;
      case 'walkin-request':
        var walkIn = walkInBorrowers().find(function (w) { return w.key === el.dataset.key; });
        openModal({ type: 'request', borrower: walkIn || null });
        break;
      case 'walkin-history': openModal({ type: 'walkin-history', key: el.dataset.key }); break;
      case 'walkin-history-see-items':
        var selectedWalkIn = walkInBorrowers().find(function (w) { return w.key === state.modal.key; });
        var selectedWalkInGroup = selectedWalkIn && walkInHistoryGroups(
          { historySearch: '', historyStatus: 'all' }, selectedWalkIn
        ).find(function (group) { return group.key === el.dataset.key && group.loans.length > 1; });
        if (selectedWalkInGroup) {
          state.modal.selectedHistoryGroupKey = selectedWalkInGroup.key;
          renderModal();
        }
        break;
      case 'walkin-history-close-items':
        if (state.modal && state.modal.type === 'walkin-history') {
          state.modal.selectedHistoryGroupKey = null;
          renderModal();
        }
        break;
      case 'walkin-history-view-all':
        if (state.modal && state.modal.type === 'walkin-history') {
          state.modal.showAllHistory = true;
          state.modal.historySearch = '';
          state.modal.historyStatus = 'all';
          state.modal.historyPage = 0;
          state.modal.selectedHistoryGroupKey = null;
          renderModal();
        }
        break;
      case 'walkin-history-summary':
        if (state.modal && state.modal.type === 'walkin-history') {
          state.modal.showAllHistory = false;
          state.modal.selectedHistoryGroupKey = null;
          renderModal();
        }
        break;
      case 'walkin-history-page':
        if (state.modal && state.modal.type === 'walkin-history') {
          var historyBorrower = walkInBorrowers().find(function (w) { return w.key === state.modal.key; });
          if (historyBorrower) {
            var historyPageCount = Math.ceil(walkInHistoryGroups(state.modal, historyBorrower).length / WALKIN_HISTORY_PAGE_SIZE);
            var pageChange = el.dataset.direction === 'next' ? 1 : -1;
            state.modal.historyPage = Math.max(0, Math.min(
              (Number(state.modal.historyPage) || 0) + pageChange,
              Math.max(0, historyPageCount - 1)
            ));
            updateWalkInHistoryResults();
          }
        }
        break;
      case 'delete-walkin': requestWalkInDeletion(el.dataset.key); break;
      case 'qr': openModal({ type: 'qr', id: id }); break;
      case 'print-qr': window.print(); break;
      case 'open-edit-profile': openModal({ type: 'edit-profile' }); break;
      case 'open-change-password': openModal({ type: 'change-password' }); break;
      case 'send-password-reset':
        auth.sendPasswordResetEmail(currentUser.email)
          .then(function () { closeModal(); toast('Password reset email sent.'); })
          .catch(fail('Could not send the password reset email'));
        break;
      case 'sign-out':
        pendingConfirm = function () {
          auth.signOut().then(function () { location.replace('login.html'); })
            .catch(fail('Could not sign out'));
        };
        openModal({ type: 'confirm', title: 'Sign out?', body: 'You\u2019ll need to sign back in to manage equipment and requests.', label: 'Sign out', danger: true });
        break;
      case 'backdrop': if (ev.target === el) closeModal(); break;
      case 'close-modal': closeModal(); break;
      case 'confirm-yes': var fn = pendingConfirm; closeModal(); if (fn) fn(); break;
    }
  });
  document.addEventListener('keydown', function (ev) {
    if (!ev.target || ev.target.id !== 'f-item-search') return;
    var input = ev.target, list = document.getElementById('f-item-list');
    if (!list) return;
    var options = list.querySelectorAll('[data-action="select-request-equipment"]');
    var active = Number(input.dataset.activeIndex || -1);
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      if (list.hidden) {
        showRequestEquipmentOptions(input);
        options = list.querySelectorAll('[data-action="select-request-equipment"]');
      }
      if (!options.length) return;
      active = ev.key === 'ArrowDown'
        ? Math.min(active + 1, options.length - 1)
        : Math.max(active - 1, 0);
      input.dataset.activeIndex = String(active);
      options.forEach(function (option, index) {
        var selected = index === active;
        option.setAttribute('aria-selected', String(selected));
        option.classList.toggle('bg-tint', selected);
      });
      input.setAttribute('aria-activedescendant', options[active].id);
      options[active].scrollIntoView({ block: 'nearest' });
      return;
    }
    if (ev.key === 'Enter') {
      ev.preventDefault();
      if (!list.hidden && active >= 0 && options[active]) {
        selectRequestEquipment(options[active].dataset.id);
      }
      return;
    }
    if (ev.key === 'Escape' && !list.hidden) {
      ev.preventDefault();
      ev.stopImmediatePropagation();
      closeRequestEquipmentOptions();
    }
  });
  document.addEventListener('focusin', function (ev) {
    if (ev.target && ev.target.id === 'f-item-search') showRequestEquipmentOptions(ev.target);
  });
  document.addEventListener('input', function (ev) {
    if (ev.target && ev.target.dataset && ev.target.dataset.action === 'walkin-history-search') {
      if (state.modal && state.modal.type === 'walkin-history') {
        state.modal.historySearch = ev.target.value;
        state.modal.historyPage = 0;
        updateWalkInHistoryResults();
      }
      return;
    }
    if (ev.target && ev.target.matches && ev.target.matches('[data-chat-input]')) {
      state.chatDraft = ev.target.value;
      resizeChatInput(ev.target);
      return;
    }
    if (ev.target && ev.target.name === 'idNumber') {
      var digits = ev.target.value.replace(/[^0-9]/g, '');
      if (ev.target.value !== digits) ev.target.value = digits;
      return;
    }
    if (ev.target && ev.target.id === 'f-item-search') {
      var itemId = document.getElementById('f-item');
      if (!itemId) return;
      var availNow = db.equipment.filter(function (e) { return itemStatus(e) === 'available'; });
      var exact = availNow.find(function (e) {
        return (e.name + ' (' + equipmentTag(e) + ')').toLowerCase() === ev.target.value.trim().toLowerCase();
      });
      itemId.value = exact ? exact.id : '';
      showRequestEquipmentOptions(ev.target);
      return;
    }
    if (ev.target && ev.target.id === 'f-image-zoom') {
      setEquipmentCropZoom(Number(ev.target.value));
      return;
    }
    var k = ev.target && ev.target.dataset && ev.target.dataset.search;
    if (k) { state.q[k] = ev.target.value; render(); }
  });
  document.addEventListener('change', function (ev) {
    if (ev.target && ev.target.dataset && ev.target.dataset.action === 'walkin-history-filter') {
      if (state.modal && state.modal.type === 'walkin-history') {
        state.modal.historyStatus = ev.target.value;
        state.modal.historyPage = 0;
        updateWalkInHistoryResults();
      }
      return;
    }
    if (ev.target && ev.target.id === 'f-cat') {
      var customCategoryWrap = document.getElementById('f-custom-category-wrap');
      var customCategoryInput = document.getElementById('f-custom-category');
      if (customCategoryWrap) customCategoryWrap.hidden = ev.target.value !== 'Other';
      if (ev.target.value === 'Other' && customCategoryInput) customCategoryInput.focus();
      return;
    }
    if (ev.target && ev.target.dataset && ev.target.dataset.action === 'users-course') {
      state.filter.usersCourse = ev.target.value; render(); return;
    }
    if (ev.target && ev.target.dataset && ev.target.dataset.action === 'inventory-category') {
      state.filter.inventoryCategory = ev.target.value; render(); return;
    }
    if (ev.target && ev.target.dataset && ev.target.dataset.action === 'walkins-sort') {
      state.walkInsSort = ev.target.value; render(); return;
    }
    if (ev.target && ev.target.name === 'role' && ev.target.form &&
        (ev.target.form.dataset.form === 'walkin' || ev.target.form.dataset.form === 'request')) {
      applyBorrowerRole(ev.target.form, ev.target.value, '');
      return;
    }
    if (ev.target && ev.target.id === 'f-borrower') {
      var who = knownBorrowers().find(function (b) { return normName(b.name) === normName(ev.target.value); });
      var frm = ev.target.form, idField = document.getElementById('f-idno'), courseField = document.getElementById('f-course');
      if (who && frm && courseField && !courseField.value && who.role) {
        var roleRadio = frm.querySelector('input[name="role"][value="' + who.role + '"]');
        if (roleRadio) roleRadio.checked = true;
        applyBorrowerRole(frm, who.role, who.course);
      }
      if (who && idField && !idField.value) idField.value = who.idNumber;
      return;
    }
    if (ev.target && ev.target.name === 'start') {
      var end = ev.target.form.elements.end;
      end.min = ev.target.value;
      if (end.value < ev.target.value) end.value = ev.target.value;
    }
    if (ev.target && ev.target.id === 'f-image') {
      startEquipmentCrop(ev.target.files[0], ev.target.form);
      return;
    }
    if (ev.target && ev.target.id === 'p-photo') {
      var pprev = $('#profile-photo-preview'), pfile = ev.target.files[0];
      if (!pprev || !pfile || !/^image\//.test(pfile.type)) return;
      var preader = new FileReader();
      preader.onload = function () { pprev.innerHTML = '<img src="' + preader.result + '" class="w-full h-full object-cover" alt="">'; };
      preader.readAsDataURL(pfile);
    }
  });
  document.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var form = ev.target;
    if (form.dataset.form === 'request') submitRequest(form);
    else if (form.dataset.form === 'add') submitAdd(form);
    else if (form.dataset.form === 'edit-equipment') submitEditEquipment(form);
    else if (form.dataset.form === 'approve-account') submitApproveRequest(form);
    else if (form.dataset.form === 'edit-profile') submitEditProfile(form);
    else if (form.dataset.form === 'chat') sendChatMessage();
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    if (state.modal) closeModal();
    else if (state.sidebarOpen) { state.sidebarOpen = false; render(); }
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) render(); });

  render();
  }
})();