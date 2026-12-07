import crypto from 'crypto';
import { z } from 'zod';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import User from '../models/User.js';
import WalletTx from '../models/WalletTx.js';
import { loadBooking } from '../services/access.js';
import { broadcastBooking, settleProvider } from '../services/bookingFlow.js';
import { credit, debit } from '../services/wallet.js';
import { notify } from '../services/notify.js';
import { ApiError, asyncHandler, pagination } from '../utils/helpers.js';

export const wallet = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 20);
  const [txs, total] = await Promise.all([
    WalletTx.find({ user: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('booking', 'trackingNo').lean(),
    WalletTx.countDocuments({ user: req.user._id }),
  ]);
  const fresh = await User.findById(req.user._id).select('walletBalance');
  res.json({ balance: fresh.walletBalance, items: txs, total, page, pages: Math.ceil(total / limit) });
});

/** Simulated top-up. An Idempotency-Key makes retries safe (the unique index rejects the second insert). */
export const topup = asyncHandler(async (req, res) => {
  const { amount } = z.object({ amount: z.coerce.number().int().min(100, 'Minimum top-up is Rs 100').max(100000, 'Maximum top-up is Rs 100,000') }).parse(req.body);
  const key = req.get('Idempotency-Key');
  if (key) {
    const dup = await WalletTx.findOne({ idempotencyKey: `${req.user._id}:${key}` });
    if (dup) {
      const u = await User.findById(req.user._id);
      return res.json({ balance: u.walletBalance, replayed: true });
    }
    try {
      await WalletTx.create({ user: req.user._id, type: 'credit', amount: 0, reason: 'topup', idempotencyKey: `${req.user._id}:${key}`, note: 'processing' });
    } catch (e) {
      if (e.code === 11000) {
        const u = await User.findById(req.user._id);
        return res.json({ balance: u.walletBalance, replayed: true });
      }
      throw e;
    }
    // Replace the placeholder with the real credit (placeholder row keeps the key reserved)
    await WalletTx.deleteOne({ idempotencyKey: `${req.user._id}:${key}` });
    const u = await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: amount } }, { new: true });
    await WalletTx.create({ user: req.user._id, type: 'credit', amount, reason: 'topup', note: 'Wallet top-up (simulated)', balanceAfter: u.walletBalance, idempotencyKey: `${req.user._id}:${key}` });
    return res.json({ balance: u.walletBalance });
  }
  const u = await credit(req.user._id, amount, 'topup', { note: 'Wallet top-up (simulated)' });
  res.json({ balance: u.walletBalance });
});

const replay = (res, payment, balance) => res.status(200).json({ payment, balance, replayed: true });

/**
 * Pay a booking from the wallet — idempotent.
 * Client sends `Idempotency-Key: <uuid>` and re-uses it on retry. The same key can never charge twice:
 *   1. a unique index on Payment.idempotencyKey
 *   2. a unique partial index allowing only ONE successful payment per booking
 *   3. an atomic balance check + decrement
 */
export const pay = asyncHandler(async (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!key || key.length < 8 || key.length > 100) throw new ApiError(400, 'Idempotency-Key header is required');

  const { booking, isCustomer } = await loadBooking(req.user, req.params.id);
  if (!isCustomer) throw new ApiError(403, 'Only the customer who made the booking can pay for it');

  const existing = await Payment.findOne({ idempotencyKey: key });
  if (existing) {
    if (String(existing.booking) !== String(booking._id) || String(existing.user) !== String(req.user._id)) throw new ApiError(422, 'This Idempotency-Key was used for a different request');
    const u = await User.findById(req.user._id);
    return replay(res, existing, u.walletBalance);
  }
  if (['Cancelled', 'Rejected'].includes(booking.status)) throw new ApiError(409, 'A cancelled or rejected booking cannot be paid');
  if (booking.paymentStatus === 'paid') throw new ApiError(409, 'This booking is already paid');

  let payment;
  try {
    payment = await Payment.create({
      booking: booking._id,
      user: req.user._id,
      amount: booking.price,
      method: 'Sahulat Wallet',
      status: 'pending',
      idempotencyKey: key,
      receiptNo: `RC-${booking.trackingNo.slice(3)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    });
  } catch (e) {
    if (e.code === 11000) {
      // A concurrent request with the same key won the race: return its result instead of charging again
      const again = await Payment.findOne({ idempotencyKey: key });
      if (again) {
        const u = await User.findById(req.user._id);
        return replay(res, again, u.walletBalance);
      }
    }
    throw e;
  }

  const user = await debit(req.user._id, booking.price, 'payment', { booking: booking._id, note: `Payment for ${booking.trackingNo}` });
  if (!user) {
    payment.status = 'failed';
    payment.failureReason = 'Insufficient wallet balance';
    await payment.save();
    throw new ApiError(402, 'Insufficient wallet balance. Please top up and try again');
  }

  try {
    payment.status = 'success';
    payment.paidAt = new Date();
    await payment.save();
  } catch (e) {
    // Another successful payment already exists for this booking: give the money back
    await credit(req.user._id, booking.price, 'refund', { booking: booking._id, note: 'Duplicate payment reversed' });
    payment.status = 'failed';
    payment.failureReason = 'Duplicate payment';
    await Payment.updateOne({ _id: payment._id }, { $set: { status: 'failed', failureReason: 'Duplicate payment' } });
    throw new ApiError(409, 'This booking is already paid');
  }

  const updated = await Booking.findOneAndUpdate({ _id: booking._id }, { $set: { paymentStatus: 'paid' } }, { new: true });
  await settleProvider(booking._id); // pays out immediately if the job was already completed
  await notify(req.user._id, { title: 'Payment successful', body: `Rs ${booking.price.toLocaleString()} paid for ${booking.trackingNo}`, type: 'payment', link: `/app/bookings/${booking._id}/receipt`, booking: booking._id });
  await notify(booking.provider.user._id, { title: 'Booking paid', body: `${booking.trackingNo} has been paid by the customer`, type: 'payment', link: `/app/jobs/${booking._id}`, booking: booking._id });
  await broadcastBooking(updated);
  res.status(201).json({ payment, balance: user.walletBalance });
});
