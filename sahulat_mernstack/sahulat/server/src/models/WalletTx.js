import mongoose from 'mongoose';

const txSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true },
    reason: { type: String, enum: ['topup', 'welcome', 'payment', 'refund', 'payout'], required: true },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    note: String,
    balanceAfter: Number,
    idempotencyKey: String,
  },
  { timestamps: true }
);

txSchema.index({ idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });

export default mongoose.model('WalletTx', txSchema);
