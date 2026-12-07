import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import { ApiError } from '../utils/helpers.js';

/**
 * Loads a booking and enforces OWNERSHIP: only its customer, its provider or an admin may touch it.
 * Every booking route goes through this.
 */
export async function loadBooking(user, id) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Booking not found');
  const booking = await Booking.findById(id)
    .populate('service')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name avatarUrl phone' } })
    .populate('customer', 'name phone area avatarUrl email');
  if (!booking) throw new ApiError(404, 'Booking not found');
  const isCustomer = String(booking.customer._id) === String(user._id);
  const isProvider = user.role === 'provider' && String(booking.provider.user._id) === String(user._id);
  const isAdmin = user.role === 'admin';
  if (!isCustomer && !isProvider && !isAdmin) throw new ApiError(403, 'This booking does not belong to you');
  return { booking, isCustomer, isProvider, isAdmin };
}
