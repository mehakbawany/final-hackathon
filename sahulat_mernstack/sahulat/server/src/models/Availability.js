import mongoose from 'mongoose';

const availabilitySchema = new mongoose.Schema({
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  slot: { type: String, required: true }, // HH:mm
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
});

// Unique index = a provider can never have the same slot twice; combined with an atomic
// "claim" (findOneAndUpdate where booking is null) this prevents double-booking.
availabilitySchema.index({ provider: 1, date: 1, slot: 1 }, { unique: true });

export default mongoose.model('Availability', availabilitySchema);
