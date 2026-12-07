import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema({
  legacyId: { type: String, unique: true },
  category: { type: String, required: true, index: true },
  name: { type: String, required: true },
  slug: { type: String, unique: true },
  minPrice: { type: Number, required: true },
  maxPrice: { type: Number, required: true },
  icon: String,
});

export default mongoose.model('Service', serviceSchema);
