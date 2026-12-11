const MAX_TICKETS = 100_000;

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function calculateTotal(ticketPrice: number, tickets: number): number {
  if (!Number.isInteger(tickets) || tickets < 1 || tickets > MAX_TICKETS) {
    throw new Error('Ticket count must be a whole number between 1 and 100000.');
  }
  if (!Number.isFinite(ticketPrice) || ticketPrice < 0) {
    throw new Error('Ticket price must be a positive number.');
  }
  return fromCents(toCents(ticketPrice) * tickets);
}
