'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { buildCheckoutChatMessage } = require('./checkout-chat-message');

test('checkout chat message names the borrower, item, and Manila checkout time', () => {
  assert.equal(
    buildCheckoutChatMessage(
      { borrower: 'Juan Dela Cruz', name: 'Camera' },
      Date.UTC(2026, 10, 29, 2, 30),
    ),
    'The Camera was successfully checked out by Juan Dela Cruz on November 29, 2026 at 10:30 AM.',
  );
});

test('checkout chat message uses safe labels for missing names', () => {
  assert.equal(
    buildCheckoutChatMessage({}, Date.UTC(2026, 10, 29, 2, 30)),
    'The requested item was successfully checked out by Borrower on November 29, 2026 at 10:30 AM.',
  );
});
