import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } });
const Counter = mongoose.model('Counter', counterSchema);

export async function nextTrackingNo(year = new Date().getFullYear()) {
  const c = await Counter.findOneAndUpdate({ _id: `booking-${year}` }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return `SH-${year}-${String(c.seq).padStart(4, '0')}`;
}

export default Counter;
