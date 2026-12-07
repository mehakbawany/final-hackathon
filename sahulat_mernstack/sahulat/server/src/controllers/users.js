import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '../models/User.js';
import { storeFile } from '../middleware/upload.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional(),
  area: z.string().trim().max(60).optional(),
  language: z.enum(['English', 'Urdu', 'Roman Urdu']).optional(),
});

export const updateMe = asyncHandler(async (req, res) => {
  const data = profileSchema.parse(req.body);
  Object.assign(req.user, data);
  if (req.file) {
    if (!req.file.mimetype.startsWith('image/')) throw new ApiError(400, 'Avatar must be an image');
    req.user.avatarUrl = await storeFile(req.file, 'sahulat/avatars');
  }
  await req.user.save();
  res.json({ user: req.user.toSafe() });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { current, next } = z
    .object({
      current: z.string().min(1),
      next: z.string().min(8, 'Password must be at least 8 characters').regex(/[A-Za-z]/, 'Needs a letter').regex(/\d/, 'Needs a number'),
    })
    .parse(req.body);
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user.passwordHash) throw new ApiError(400, 'Your account uses Google sign-in, so it has no password to change');
  if (!(await bcrypt.compare(current, user.passwordHash))) throw new ApiError(400, 'Current password is incorrect');
  user.passwordHash = await bcrypt.hash(next, 10);
  await user.save();
  res.json({ ok: true });
});
