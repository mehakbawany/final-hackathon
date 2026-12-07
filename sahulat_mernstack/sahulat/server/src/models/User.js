import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    // Google-only accounts have no password (they can still sign in with Google)
    passwordHash: { type: String, select: false },
    googleId: { type: String, index: true, sparse: true },
    authProvider: { type: String, enum: ['password', 'google'], default: 'password' },
    role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer', index: true },
    area: { type: String, trim: true },
    city: { type: String, default: 'Karachi' },
    gender: { type: String },
    language: { type: String, enum: ['English', 'Urdu', 'Roman Urdu'], default: 'English' },
    avatarUrl: String,
    walletBalance: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    legacyId: { type: String, index: true },
  },
  { timestamps: true }
);

userSchema.methods.toSafe = function () {
  const o = this.toObject();
  delete o.passwordHash;
  delete o.googleId;
  delete o.__v;
  return o;
};

export default mongoose.model('User', userSchema);
