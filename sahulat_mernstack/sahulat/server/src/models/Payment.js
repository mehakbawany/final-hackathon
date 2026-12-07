import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    amount: { type: Number, required: true, min: 0 },
    method: { type: String, default: 'Sahulat Wallet' },
    status: { type: String, enum: ['pending', 'success', 'failed', 'refunded'], default: 'pending', index: true },
    failureReason: String,
    idempotencyKey: { type: String },
    receiptNo: String,
    paidAt: Date,
    refundedAt: Date,
    refundAmount: Number,
    flaggedFraud: { type: Boolean, default: false },
    legacyId: String,
  },
  { timestamps: true }
);

// Same key can never create two charges.
paymentSchema.index({ idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });
// A booking can have at most one successful payment (second line of defence).
paymentSchema.index({ booking: 1 }, { unique: true, partialFilterExpression: { status: 'success' } });

export default mongoose.model('Payment', paymentSchema);
