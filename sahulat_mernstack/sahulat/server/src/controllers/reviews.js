import mongoose from 'mongoose';
import { z } from 'zod';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import Provider from '../models/Provider.js';
import { notify } from '../services/notify.js';
import { ApiError, asyncHandler, pagination } from '../utils/helpers.js';

export const create = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = z
    .object({ bookingId: z.string(), rating: z.coerce.number().int().min(1).max(5), comment: z.string().trim().max(500).optional().default('') })
    .parse(req.body);
  if (!mongoose.isValidObjectId(bookingId)) throw new ApiError(404, 'Booking not found');
  const booking = await Booking.findById(bookingId).populate('provider', 'user');
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (String(booking.customer) !== String(req.user._id)) throw new ApiError(403, 'You can only review your own bookings');
  if (booking.status !== 'Completed') throw new ApiError(409, 'You can review a booking after it is completed');

  let review;
  try {
    review = await Review.create({ booking: booking._id, customer: req.user._id, provider: booking.provider._id, rating, comment });
  } catch (e) {
    if (e.code === 11000) throw new ApiError(409, 'You already reviewed this booking');
    throw e;
  }
  await Booking.updateOne({ _id: booking._id }, { $set: { reviewed: true } });
  // Atomic running-average aggregation (no read-modify-write race)
  await Provider.updateOne({ _id: booking.provider._id }, [
    {
      $set: {
        ratingAvg: { $round: [{ $divide: [{ $add: [{ $multiply: ['$ratingAvg', '$ratingCount'] }, rating] }, { $add: ['$ratingCount', 1] }] }, 2] },
        ratingCount: { $add: ['$ratingCount', 1] },
      },
    },
  ]);
  await notify(booking.provider.user, { title: `New ${rating}★ review`, body: comment || `${booking.trackingNo} was rated ${rating} stars`, type: 'info', link: `/app/jobs/${booking._id}`, booking: booking._id });
  res.status(201).json({ review });
});

export const list = asyncHandler(async (req, res) => {
  const { provider } = req.query;
  if (!provider || !mongoose.isValidObjectId(provider)) throw new ApiError(400, 'provider is required');
  const { page, limit, skip } = pagination(req.query, 10);
  const [items, total] = await Promise.all([
    Review.find({ provider }).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('customer', 'name').lean(),
    Review.countDocuments({ provider }),
  ]);
  res.json({
    items: items.map((r) => ({ _id: r._id, rating: r.rating, comment: r.comment, createdAt: r.createdAt, name: r.customer ? `${r.customer.name.split(' ')[0]} ${r.customer.name.split(' ')[1]?.[0] || ''}.` : 'Customer' })),
    total,
    page,
    pages: Math.ceil(total / limit),
  });
});
