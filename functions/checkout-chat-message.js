'use strict';

function buildCheckoutChatMessage(loan, checkedOutAt) {
  if (!Number.isFinite(checkedOutAt)) {
    throw new TypeError('Checkout timestamp must be a finite number.');
  }

  const borrower =
    typeof loan.borrower === 'string' && loan.borrower.trim()
      ? loan.borrower.trim()
      : 'Borrower';
  const itemName =
    typeof loan.name === 'string' && loan.name.trim()
      ? loan.name.trim()
      : 'requested item';
  const checkoutDate = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(checkedOutAt));

  return `The ${itemName} was successfully checked out by ${borrower} on ${checkoutDate}.`;
}

module.exports = { buildCheckoutChatMessage };
