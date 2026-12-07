import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';
import { config } from '../config.js';
import File from '../models/File.js';
import { ApiError } from '../utils/helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.resolve(__dirname, '../../uploads');

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) return cb(new ApiError(400, 'Only JPG, PNG, WEBP or PDF files are allowed'));
    cb(null, true);
  },
});

const cloudOn = Boolean(config.cloudinary.cloudName && config.cloudinary.apiKey && config.cloudinary.apiSecret);
if (cloudOn) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
    secure: true,
  });
}

/** Stores a multer memory file on Cloudinary (if configured), MongoDB (on Vercel) or local disk. Returns a URL. */
export async function storeFile(file, folder = 'sahulat') {
  if (cloudOn) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream({ folder, resource_type: 'auto' }, (err, result) =>
        err ? reject(err) : resolve(result.secure_url)
      );
      stream.end(file.buffer);
    });
  }
  // Vercel's disk is read-only, so keep the file in MongoDB and serve it from GET /api/files/:id
  if (process.env.VERCEL) {
    const doc = await File.create({ name: file.originalname, mime: file.mimetype, size: file.size, data: file.buffer });
    return `/api/files/${doc._id}`;
  }
  const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' }[file.mimetype];
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
}
