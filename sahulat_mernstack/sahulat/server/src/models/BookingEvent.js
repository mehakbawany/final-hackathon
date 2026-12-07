import mongoose from 'mongoose';

/**
 * Append-only status history. Update/delete operations are blocked at the
 * schema level, so the history can never be edited through Mongoose.
 */
const eventSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    status: { type: String, required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    byRole: { type: String, enum: ['customer', 'provider', 'admin', 'system'], default: 'system' },
    note: String,
    at: { type: Date, default: Date.now, immutable: true },
  },
  { versionKey: false }
);

const block = function (next) {
  next(new Error('Booking status history is immutable'));
};
['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndDelete', 'findOneAndReplace', 'deleteOne', 'deleteMany', 'replaceOne'].forEach((op) => {
  eventSchema.pre(op, block);
});
eventSchema.pre('save', function (next) {
  if (!this.isNew) return next(new Error('Booking status history is immutable'));
  next();
});

export default mongoose.model('BookingEvent', eventSchema);
