import mongoose from 'mongoose';
import { z } from 'zod';
import Availability from '../models/Availability.js';
import Provider from '../models/Provider.js';
import { ApiError, SLOTS, asyncHandler, slotToDate } from '../utils/helpers.js';

const todayKarachi = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Karachi' }).format(new Date());
const dateRx = /^\d{4}-\d{2}-\d{2}$/;

/** Public: open slots for a provider (future only, booked slots shown as taken so the UI can grey them). */
export const publicList = asyncHandler(async (req, res) => {
  const { provider, from = todayKarachi(), to } = req.query;
  if (!mongoose.isValidObjectId(provider)) throw new ApiError(400, 'provider is required');
  const end = to || new Date(Date.now() + 21 * 864e5).toISOString().slice(0, 10);
  const rows = await Availability.find({ provider, date: { $gte: from, $lte: end } }).sort({ date: 1, slot: 1 }).lean();
  const now = Date.now();
  res.json({ items: rows.filter((r) => slotToDate(r.date, r.slot).getTime() > now + 30 * 60 * 1000).map((r) => ({ date: r.date, slot: r.slot, booked: Boolean(r.booking) })) });
});

export const mine = asyncHandler(async (req, res) => {
  const p = await Provider.findOne({ user: req.user._id });
  if (!p) throw new ApiError(404, 'Provider profile not found');
  const { from = todayKarachi(), to } = req.query;
  const end = to || new Date(Date.now() + 28 * 864e5).toISOString().slice(0, 10);
  const rows = await Availability.find({ provider: p._id, date: { $gte: from, $lte: end } }).sort({ date: 1, slot: 1 }).populate('booking', 'trackingNo status serviceName').lean();
  res.json({ items: rows.map((r) => ({ date: r.date, slot: r.slot, booked: Boolean(r.booking), booking: r.booking || null })) });
});

const setSchema = z.object({
  dates: z.array(z.string().regex(dateRx)).min(1).max(31),
  slots: z.array(z.enum(SLOTS)).max(SLOTS.length),
});

/**
 * Sets the open slots for one or more dates.
 * Booked slots can never be removed (this is what keeps customers' bookings safe from conflicts).
 */
export const setMine = asyncHandler(async (req, res) => {
  const { dates, slots } = setSchema.parse(req.body);
  const p = await Provider.findOne({ user: req.user._id });
  if (!p) throw new ApiError(404, 'Provider profile not found');
  if (p.status !== 'verified') throw new ApiError(403, 'Only verified providers can publish availability');
  const today = todayKarachi();
  const keep = new Set(slots);
  let added = 0;
  let removed = 0;
  let locked = 0;
  for (const date of dates) {
    if (date < today) continue;
    const existing = await Availability.find({ provider: p._id, date }).lean();
    const have = new Set(existing.map((e) => e.slot));
    const toAdd = slots.filter((s) => !have.has(s));
    if (toAdd.length) {
      await Availability.bulkWrite(toAdd.map((slot) => ({ updateOne: { filter: { provider: p._id, date, slot }, update: { $setOnInsert: { booking: null } }, upsert: true } })));
      added += toAdd.length;
    }
    const drop = existing.filter((e) => !keep.has(e.slot));
    locked += drop.filter((e) => e.booking).length;
    const res2 = await Availability.deleteMany({ provider: p._id, date, slot: { $in: drop.filter((e) => !e.booking).map((e) => e.slot) }, booking: null });
    removed += res2.deletedCount;
  }
  res.json({ added, removed, locked, message: locked ? `${locked} booked slot(s) were kept because customers already booked them` : 'Availability updated' });
});
