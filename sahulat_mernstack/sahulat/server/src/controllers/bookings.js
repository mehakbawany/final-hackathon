import { z } from 'zod';
import Booking from '../models/Booking.js';
import BookingEvent from '../models/BookingEvent.js';
import Availability from '../models/Availability.js';
import Provider from '../models/Provider.js';
import Payment from '../models/Payment.js';
import { nextTrackingNo } from '../models/Counter.js';
import { loadBooking } from '../services/access.js';
import { broadcastBooking, logEvent, releaseSlot, transition } from '../services/bookingFlow.js';
import { notify } from '../services/notify.js';
import { ApiError, STATUSES, asyncHandler, escapeRegex, pagination, priceFor, slotToDate, SLOTS } from '../utils/helpers.js';

const createSchema = z.object({
  providerId: z.string().min(1),
  area: z.string().trim().min(2, 'Choose your area'),
  address: z.string().trim().min(5, 'Enter your address').max(200),
  notes: z.string().trim().max(500).optional().default(''),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date'),
  slot: z.enum(SLOTS, { errorMap: () => ({ message: 'Choose a time slot' }) }),
  channel: z.enum(['Web', 'App', 'AI Assistant']).optional().default('Web'),
});

export const create = asyncHandler(async (req, res) => {
  const d = createSchema.parse(req.body);
  const provider = await Provider.findById(d.providerId).populate('service').populate('user', 'name');
  if (!provider || provider.status !== 'verified') throw new ApiError(400, 'This provider is not available for booking');
  const when = slotToDate(d.date, d.slot);
  if (Number.isNaN(+when) || when.getTime() < Date.now() + 30 * 60 * 1000) throw new ApiError(400, 'Please pick a time at least 30 minutes from now');

  const booking = new Booking({
    customer: req.user._id,
    provider: provider._id,
    service: provider.service._id,
    serviceName: provider.service.name,
    category: provider.service.category,
    area: d.area,
    address: d.address,
    notes: d.notes,
    date: d.date,
    slot: d.slot,
    scheduledFor: when,
    price: priceFor(provider.service, provider.yearsExperience),
    channel: d.channel,
  });

  // Atomically claim the slot. If two customers click at once, exactly one claim succeeds.
  const claimed = await Availability.findOneAndUpdate({ provider: provider._id, date: d.date, slot: d.slot, booking: null }, { $set: { booking: booking._id } });
  if (!claimed) throw new ApiError(409, 'That slot was just taken. Please choose another time');

  try {
    booking.trackingNo = await nextTrackingNo();
    await booking.save();
  } catch (e) {
    await Availability.updateOne({ _id: claimed._id }, { $set: { booking: null } });
    throw e;
  }
  await logEvent(booking, 'Requested', req.user, 'Booking created');

  await notify(provider.user._id, {
    title: 'New job request',
    body: `${booking.serviceName} in ${booking.area} · ${d.date} ${d.slot} · Rs ${booking.price.toLocaleString()}`,
    type: 'booking',
    link: `/app/jobs/${booking._id}`,
    booking: booking._id,
  });
  await broadcastBooking(booking, 'booking:new');
  res.status(201).json({ booking });
});

const listFilter = async (req) => {
  const f = {};
  if (req.user.role === 'customer') f.customer = req.user._id;
  else if (req.user.role === 'provider') {
    const p = await Provider.findOne({ user: req.user._id }).select('_id');
    f.provider = p?._id;
  }
  const { status, category, area, q, from, to, paymentStatus, provider, customer } = req.query;
  if (status) {
    const list = String(status).split(',').filter((s) => STATUSES.includes(s));
    if (list.length) f.status = { $in: list };
  }
  if (category) f.category = category;
  if (area) f.area = area;
  if (paymentStatus) f.paymentStatus = paymentStatus;
  if (req.user.role === 'admin') {
    if (provider) f.provider = provider;
    if (customer) f.customer = customer;
  }
  if (from || to) {
    f.createdAt = {};
    if (from) f.createdAt.$gte = new Date(from);
    if (to) f.createdAt.$lte = new Date(new Date(to).getTime() + 864e5 - 1);
  }
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    f.$or = [{ trackingNo: rx }, { serviceName: rx }, { area: rx }];
  }
  return f;
};
export { listFilter };

export const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 15);
  const filter = await listFilter(req);
  const [items, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: 'provider', select: 'user status ratingAvg', populate: { path: 'user', select: 'name avatarUrl' } })
      .populate('customer', 'name avatarUrl'),
    Booking.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

export const getOne = asyncHandler(async (req, res) => {
  const { booking } = await loadBooking(req.user, req.params.id);
  const history = await BookingEvent.find({ booking: booking._id }).sort({ at: 1 }).lean();
  const payment = await Payment.findOne({ booking: booking._id, status: { $in: ['success', 'refunded'] } }).lean();
  res.json({ booking, history, payment });
});

const statusSchema = z.object({ status: z.enum(STATUSES), note: z.string().trim().max(200).optional() });

export const updateStatus = asyncHandler(async (req, res) => {
  const { status: to, note } = statusSchema.parse(req.body);
  const { booking, isCustomer, isProvider, isAdmin } = await loadBooking(req.user, req.params.id);

  // Role rules, enforced on the server (the UI only hides buttons)
  if (to === 'Cancelled') {
    if (isCustomer && !['Requested', 'Accepted'].includes(booking.status)) throw new ApiError(403, 'You can only cancel before the provider is on the way');
    if (!isCustomer && !isProvider && !isAdmin) throw new ApiError(403, 'Not allowed');
  } else if (!isProvider) {
    throw new ApiError(403, 'Only the assigned provider can move the job forward');
  }
  const result = await transition(booking, to, req.user, note);
  res.json({ booking: result.booking, refund: result.refund });
});

export const receipt = asyncHandler(async (req, res) => {
  const { booking } = await loadBooking(req.user, req.params.id);
  const payment = await Payment.findOne({ booking: booking._id, status: { $in: ['success', 'refunded'] } }).lean();
  if (!payment) throw new ApiError(404, 'No receipt yet — this booking has not been paid');
  const history = await BookingEvent.find({ booking: booking._id }).sort({ at: 1 }).lean();
  res.json({ booking, payment, history });
});
