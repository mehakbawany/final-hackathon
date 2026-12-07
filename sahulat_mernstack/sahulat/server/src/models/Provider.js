import mongoose from 'mongoose';

const docSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['cnic', 'certificate', 'photo', 'other'], default: 'other' },
    name: String,
    url: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const providerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', index: true },
    category: { type: String, index: true },
    areas: [String],
    bio: { type: String, maxlength: 600 },
    yearsExperience: { type: Number, default: 0, min: 0, max: 60 },
    // incomplete -> (applies) pending -> verified | rejected
    status: { type: String, enum: ['incomplete', 'pending', 'verified', 'rejected'], default: 'incomplete', index: true },
    documents: [docSchema],
    rejectionReason: String,
    verifiedAt: Date,
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    legacyId: { type: String, index: true },
  },
  { timestamps: true }
);

providerSchema.index({ status: 1, category: 1, ratingAvg: -1 });

export default mongoose.model('Provider', providerSchema);
