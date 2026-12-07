export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const STATUSES = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Rejected', 'Cancelled'];

// Allowed forward transitions. Anything not listed here is rejected.
export const FLOW = {
  Requested: ['Accepted', 'Rejected', 'Cancelled'],
  Accepted: ['On the way', 'Cancelled'],
  'On the way': ['In Progress', 'Cancelled'],
  'In Progress': ['Completed'],
  Completed: [],
  Cancelled: [],
};

export const SLOTS = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00'];

// Slots are Karachi local time (UTC+5, no DST)
export const slotToDate = (date, slot) => new Date(`${date}T${slot}:00+05:00`);

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Deterministic provider price inside the service price range (experience raises the quote)
export function priceFor(service, years = 0) {
  const span = service.maxPrice - service.minPrice;
  const raw = service.minPrice + (span * Math.min(Number(years) || 0, 20) / 20) * 0.7;
  return Math.max(service.minPrice, Math.round(raw / 50) * 50);
}

export const pagination = (q, defLimit = 20) => {
  const page = Math.max(1, parseInt(q.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(q.limit) || defLimit));
  return { page, limit, skip: (page - 1) * limit };
};
