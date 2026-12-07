import Booking from '../models/Booking.js';
import BookingEvent from '../models/BookingEvent.js';
import Availability from '../models/Availability.js';
import Payment from '../models/Payment.js';
import Provider from '../models/Provider.js';
import { config } from '../config.js';
import { ApiError, FLOW } from '../utils/helpers.js';
import { credit } from './wallet.js';
import { notify } from './notify.js';

export const briefOf = (b) => ({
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
 * Kept so existing callers don't change. Live updates no longer need a push: every booking write bumps
 * `updatedAt`, and clients pick the change up through GET /api/live/poll (a few seconds at most).
 */
export async function broadcastBooking() {}

export async function logEvent(booking, status, actor, note) {
  return BookingEvent.create({ booking: booking._id, status, by: actor?._id, byRole: actor?.role || 'system', note });
}

/** Releases the provider slot held by a booking so somebody else can take it. */
export const releaseSlot = (booking) => Availability.updateOne({ booking: booking._id }, { $set: { booking: null } });

/** Pays the provider (minus commission) once a paid booking is completed. Idempotent via the payoutDone flag. */
export async function settleProvider(bookingId) {
  const b = await Booking.findOneAndUpdate(
    { _id: bookingId, status: 'Completed', paymentStatus: 'paid', payoutDone: false },
    { $set: { payoutDone: true } },
    { new: true }
  ).populate('provider', 'user');
  if (!b) return null;
  const net = Math.round(b.price * (1 - config.commissionRate));
  await credit(b.provider.user, net, 'payout', { booking: b._id, note: `Payout for ${b.trackingNo}` });
  await notify(b.provider.user, {
    title: 'Payout received',
    body: `Rs ${net.toLocaleString()} added to your wallet for ${b.trackingNo}`,
    type: 'payment',
    link: `/app/jobs/${b._id}`,
    booking: b._id,
  });
  return b;
}

async function refundIfPaid(booking, actor) {
  if (booking.paymentStatus !== 'paid') return 0;
  const hoursLeft = (new Date(booking.scheduledFor) - Date.now()) / 36e5;
  const late = actor.role === 'customer' && booking.category === 'Home Services' && hoursLeft < 2;
  const fee = late ? config.lateCancelFee : 0;
  const refund = Math.max(0, booking.price - fee);
  const flipped = await Booking.updateOne({ _id: booking._id, paymentStatus: 'paid' }, { $set: { paymentStatus: 'refunded' } });
  if (!flipped.modifiedCount) return 0; // somebody else already refunded
  await Payment.updateOne({ booking: booking._id, status: 'success' }, { $set: { status: 'refunded', refundedAt: new Date(), refundAmount: refund } });
  if (refund > 0) await credit(booking.customer._id || booking.customer, refund, 'refund', { booking: booking._id, note: fee ? `Refund for ${booking.trackingNo} (Rs ${fee} late-cancel fee)` : `Refund for ${booking.trackingNo}` });
  return refund;
}

/**
 * The single place where a booking status may change.
 * - validates the transition against FLOW
 * - uses a compare-and-set on the current status (two simultaneous clicks cannot both win)
 * - appends an immutable history event, then notifies over DB + sockets
 */
export async function transition(booking, to, actor, note) {
  const from = booking.status;
  if (!FLOW[from]?.includes(to)) throw new ApiError(409, `A booking that is "${from}" cannot move to "${to}"`);

  const set = { status: to };
  if (to === 'Cancelled') set.cancelledBy = actor.role;
  const updated = await Booking.findOneAndUpdate({ _id: booking._id, status: from }, { $set: set }, { new: true })
    .populate('service')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name avatarUrl phone' } })
    .populate('customer', 'name phone area avatarUrl email');
  if (!updated) throw new ApiError(409, 'This booking was just updated by someone else. Please refresh');

  await logEvent(updated, to, actor, note);

  let refund = 0;
  if (to === 'Cancelled' || to === 'Rejected') {
    await releaseSlot(updated);
    refund = await refundIfPaid(updated, actor);
  }
  if (to === 'Completed') await settleProvider(updated._id);

  const fresh = await Booking.findById(updated._id).populate('service').populate({ path: 'provider', populate: { path: 'user', select: 'name avatarUrl phone' } }).populate('customer', 'name phone area avatarUrl email');

  // Notifications: tell the other side(s)
  const providerUserId = fresh.provider.user._id;
  const label = { Accepted: 'accepted your booking', Rejected: 'rejected your booking', 'On the way': 'is on the way', 'In Progress': 'has started the job', Completed: 'marked the job as completed', Cancelled: 'cancelled the booking' }[to];
  if (actor.role !== 'customer') {
    await notify(fresh.customer._id, {
      title: `${fresh.trackingNo} · ${to}`,
      body: ['Cancelled', 'Rejected'].includes(to) && refund ? `Booking ${to.toLowerCase()}. Rs ${refund.toLocaleString()} refunded to your wallet.` : `${fresh.provider.user.name} ${label}.`,
      type: 'booking',
      link: `/app/bookings/${fresh._id}`,
      booking: fresh._id,
    });
  }
  if (actor.role !== 'provider' && (to === 'Cancelled' || to === 'Completed')) {
    await notify(providerUserId, { title: `${fresh.trackingNo} · ${to}`, body: `Booking ${to.toLowerCase()} by ${actor.role}.`, type: 'booking', link: `/app/jobs/${fresh._id}`, booking: fresh._id });
  }
  await broadcastBooking(fresh);
  return { booking: fresh, refund };
}
