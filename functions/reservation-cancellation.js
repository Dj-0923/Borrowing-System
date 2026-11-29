'use strict';

function reservationDurationText(loan) {
  if (loan.durationType === 'hours') {
    const start = Date.parse(loan.startAt);
    const end = Date.parse(loan.endAt);
    if (Number.isFinite(start) && Number.isFinite(end) && end >= start) {
      const hours = Math.max(1, Math.ceil((end - start) / 3600000));
      return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
    }
  }

  if (typeof loan.start === 'string' && typeof loan.end === 'string') {
    const start = Date.parse(`${loan.start}T00:00:00Z`);
    const end = Date.parse(`${loan.end}T00:00:00Z`);
    if (Number.isFinite(start) && Number.isFinite(end) && end >= start) {
      const days = Math.floor((end - start) / 86400000) + 1;
      return `${days} ${days === 1 ? 'day' : 'days'}`;
    }
  }

  return 'the reserved period';
}

function buildReservationCancelledMessage(loan) {
  const borrower =
    typeof loan.borrower === 'string' && loan.borrower.trim()
      ? loan.borrower.trim()
      : 'Borrower';
  const itemName =
    typeof loan.name === 'string' && loan.name.trim()
      ? loan.name.trim()
      : 'requested item';
  return `Admin canceled your reservation of ${itemName} for ${reservationDurationText(loan)}. The item was not checked out.`;
}

module.exports = {
  buildReservationCancelledMessage,
  reservationDurationText,
};
