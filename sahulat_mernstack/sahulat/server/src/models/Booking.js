import mongoose from 'mongoose';
import crypto from 'crypto';

const bookingSchema = new mongoose.Schema(
  {
    trackingNo: { type: String, unique: true, index: true }, // SH-2026-0001
    publicToken: { type: String, unique: true, default: () => crypto.randomBytes(12).toString('hex') },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true, index: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    // denormalised for fast dashboard aggregation
    serviceName: String,
    category: { type: String, index: true },
    area: { type: String, index: true },
    address: String,
    notes: { type: String, maxlength: 500 },
    scheduledFor: { type: Date, index: true },
    date: String,
    slot: String,
    price: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Rejected', 'Cancelled'],
      default: 'Requested',
      index: true,
    },
    paymentStatus: { type: String, enum: ['unpaid', 'paid', 'refunded'], default: 'unpaid' },
    payoutDone: { type: Boolean, default: false },
    channel: { type: String, default: 'Web' },
    cancelledBy: { type: String, enum: ['customer', 'provider', 'admin', null], default: null },
    noShow: { type: Boolean, default: false },
    reviewed: { type: Boolean, default: false },
    legacyId: String,
  },
  { timestamps: true }
);

bookingSchema.index({ createdAt: -1 });

export default mongoose.model('Booking', bookingSchema);
