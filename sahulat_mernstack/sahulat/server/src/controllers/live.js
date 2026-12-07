import Booking from '../models/Booking.js';
import Notification from '../models/Notification.js';
import Provider from '../models/Provider.js';
import { asyncHandler } from '../utils/helpers.js';

const brief = (b) => ({
  _id: b._id,
  trackingNo: b.trackingNo,
  status: b.status,
  paymentStatus: b.paymentStatus,
  price: b.price,
  serviceName: b.serviceName,
  scheduledFor: b.scheduledFor,
  updatedAt: b.updatedAt,
});

/**
 * Real-time without WebSockets (works on Vercel serverless).
 * The browser calls this every few seconds with `since` = the serverTime of its previous call and gets:
 *   - new notifications + the unread count   → bell badge + toast
 *   - bookings it is allowed to see that changed since then → open pages refresh themselves
 * Ownership rules are the same as everywhere else: customers see their own bookings, providers theirs, admins all.
 */
export const poll = asyncHandler(async (req, res) => {
  const serverTime = new Date();
  const unread = await Notification.countDocuments({ user: req.user._id, read: false });
  const sinceRaw = req.query.since ? new Date(String(req.query.since)) : null;
  if (!sinceRaw || Number.isNaN(+sinceRaw)) return res.json({ serverTime, unread, notifications: [], bookings: [] });
  // Never look back further than 10 minutes (a laptop that slept shouldn't trigger a flood of toasts)
  const since = new Date(Math.max(+sinceRaw, Date.now() - 10 * 60 * 1000));

  const bookingFilter = { updatedAt: { $gt: since } };
  if (req.user.role === 'customer') bookingFilter.customer = req.user._id;
  if (req.user.role === 'provider') {
    const p = await Provider.findOne({ user: req.user._id }).select('_id').lean();
    bookingFilter.provider = p?._id || null;
  }

  const [notifications, bookings] = await Promise.all([
    Notification.find({ user: req.user._id, createdAt: { $gt: since } }).sort({ createdAt: -1 }).limit(20).lean(),
    Booking.find(bookingFilter).sort({ updatedAt: -1 }).limit(20).select('trackingNo status paymentStatus price serviceName scheduledFor updatedAt').lean(),
  ]);
  res.json({ serverTime, unread, notifications, bookings: bookings.map(brief) });
});
