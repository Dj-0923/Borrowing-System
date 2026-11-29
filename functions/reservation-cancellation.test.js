'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {
  buildReservationCancelledMessage,
  reservationDurationText,
} = require('./reservation-cancellation');

test('reservation cancellation names the item and day period', () => {
  assert.equal(
    reservationDurationText({
      durationType: 'days',
      start: '2026-11-29',
      end: '2026-12-01',
    }),
    '3 days',
  );
  assert.equal(
    buildReservationCancelledMessage({
      borrower: 'Juan Dela Cruz',
      name: 'Camera',
      durationType: 'days',
      start: '2026-11-29',
      end: '2026-12-01',
    }),
    'Admin canceled your reservation of Camera for 3 days. The item was not checked out.',
  );
});

test('reservation cancellation supports hourly loans', () => {
  assert.equal(
    reservationDurationText({
      durationType: 'hours',
      startAt: '2026-11-29T09:00:00.000Z',
      endAt: '2026-11-29T11:30:00.000Z',
    }),
    '3 hours',
  );
});
