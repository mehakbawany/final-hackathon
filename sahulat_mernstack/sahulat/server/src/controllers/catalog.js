import Service from '../models/Service.js';
import User from '../models/User.js';
import Provider from '../models/Provider.js';
import Booking from '../models/Booking.js';
import BookingEvent from '../models/BookingEvent.js';
import Review from '../models/Review.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

export const services = asyncHandler(async (_req, res) => {
  const items = await Service.find().sort({ category: 1, name: 1 }).lean();
  res.json({ items });
});

export const stats = asyncHandler(async (_req, res) => {
  const [customers, providers, completed, ratings] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Provider.countDocuments({ status: 'verified' }),
    Booking.countDocuments({ status: 'Completed' }),
    Provider.aggregate([{ $match: { status: 'verified', ratingCount: { $gt: 0 } } }, { $group: { _id: null, avg: { $avg: '$ratingAvg' } } }]),
  ]);
  res.json({ customers, providers, completed, areas: 12, avgRating: Math.round((ratings[0]?.avg || 0) * 10) / 10 });
});

/** Public tracking page — deliberately limited info (no address, price, phone or customer name). */
export const track = asyncHandler(async (req, res) => {
  const b = await Booking.findOne({ publicToken: String(req.params.token) }).populate({ path: 'provider', populate: { path: 'user', select: 'name' } });
  if (!b) throw new ApiError(404, 'Tracking link not found');
  const history = await BookingEvent.find({ booking: b._id }).sort({ at: 1 }).select('status at -_id').lean();
  res.json({
    trackingNo: b.trackingNo,
    service: b.serviceName,
    category: b.category,
    area: b.area,
    scheduledFor: b.scheduledFor,
    status: b.status,
    provider: { firstName: b.provider.user.name.split(' ')[0], verified: b.provider.status === 'verified', rating: b.provider.ratingAvg },
    history,
  });
});

export const testimonials = asyncHandler(async (_req, res) => {
  const items = await Review.find({ rating: { $gte: 4 }, comment: { $exists: true, $ne: '' } })
    .sort({ createdAt: -1 })
    .limit(30)
    .populate('customer', 'name area')
    .populate({ path: 'booking', select: 'serviceName' })
    .lean();
  const out = items
    .filter((r) => r.comment && r.comment.length > 25 && r.customer)
    .slice(0, 9)
    .map((r) => ({ rating: r.rating, comment: r.comment, name: r.customer.name.split(' ')[0] + ' ' + (r.customer.name.split(' ')[1]?.[0] || '') + '.', area: r.customer.area, service: r.booking?.serviceName }));
  res.json({ items: out });
});
