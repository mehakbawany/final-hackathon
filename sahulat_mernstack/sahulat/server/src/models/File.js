import mongoose from 'mongoose';

/** Uploaded files kept in MongoDB. Used when Cloudinary is not configured and the disk is read-only (Vercel). */
const fileSchema = new mongoose.Schema(
  {
    name: String,
    mime: { type: String, required: true },
    size: Number,
    data: { type: Buffer, required: true },
  },
  { timestamps: true }
);

export default mongoose.model('File', fileSchema);
