import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import * as c from '../controllers/index.js';
import { asyncHandler } from '../utils/helpers.js';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import User from '../models/User.js';
import mongoose from 'mongoose';
import Provider from '../models/Provider.js';
import { isSeeded, runSeedWithLock } from '../seed/ensureSeed.js';
import { ApiError } from '../utils/helpers.js';

const r = Router();

// Optional auth (public routes that behave differently for admins / owners)
const optionalAuth = asyncHandler(async (req, _res, next) => {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  if (t) {
    try {
      req.user = await User.findById(jwt.verify(t, config.jwtSecret).id);
    } catch {
      /* ignore */
    }
  }
  next();
});

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts. Try again in a few minutes' } });

// Health: also tells you if MongoDB is connected and whether the data pack is imported (handy when debugging deploys)
r.get('/health', asyncHandler(async (_q, s) => {
  const seeded = await isSeeded().catch(() => false);
  s.json({
    ok: true,
    time: new Date(),
    db: mongoose.connection.readyState === 1 ? mongoose.connection.name : 'disconnected',
    seeded,
    providers: await Provider.estimatedDocumentCount().catch(() => 0),
    googleLogin: Boolean(config.googleClientId),
  });
}));

// Manual repair button: POST /api/setup/reseed with header  x-setup-key: <SETUP_KEY>  (disabled unless SETUP_KEY is set)
r.post('/setup/reseed', asyncHandler(async (req, res) => {
  if (!config.setupKey || req.headers['x-setup-key'] !== config.setupKey) throw new ApiError(403, 'Not allowed');
  res.json({ ok: true, summary: await runSeedWithLock({ force: true }) });
}));

// Files stored in MongoDB (Vercel) and seeded sample documents
r.get('/files/:id', c.files.getFile);
r.get('/public/sample/:name', c.files.sample);

// Real-time (polling) — replaces Socket.IO so the API can run as serverless functions
r.get('/live/poll', protect, c.live.poll);

// ---------- Auth ----------
r.post('/auth/register', authLimiter, c.auth.register);
r.post('/auth/login', authLimiter, c.auth.login);
r.post('/auth/google', authLimiter, c.auth.google);
r.get('/auth/me', protect, c.auth.me);
r.put('/users/me', protect, upload.single('avatar'), c.users.updateMe);
r.put('/users/me/password', protect, c.users.changePassword);

// ---------- Public ----------
r.get('/services', c.catalog.services);
r.get('/public/stats', c.catalog.stats);
r.get('/public/track/:token', c.catalog.track);
r.get('/public/testimonials', c.catalog.testimonials);
r.get('/availability', c.availability.publicList);
r.get('/reviews', c.reviews.list);

// ---------- Providers ----------
r.get('/providers', c.providers.list);
r.get('/providers/me', protect, authorize('provider'), c.providers.mine);
r.put('/providers/me/application', protect, authorize('provider'), upload.array('documents', 5), c.providers.apply);
r.get('/providers/:id', optionalAuth, c.providers.getOne);
r.get('/availability/me', protect, authorize('provider'), c.availability.mine);
r.put('/availability/me', protect, authorize('provider'), c.availability.setMine);

// ---------- Bookings ----------
r.post('/bookings', protect, authorize('customer'), c.bookings.create);
r.get('/bookings', protect, c.bookings.list);
r.get('/bookings/:id', protect, c.bookings.getOne);
r.patch('/bookings/:id/status', protect, c.bookings.updateStatus);
r.get('/bookings/:id/receipt', protect, c.bookings.receipt);
r.post('/bookings/:id/pay', protect, authorize('customer'), c.payments.pay);
r.post('/reviews', protect, authorize('customer'), c.reviews.create);

// ---------- Wallet ----------
r.get('/wallet', protect, c.payments.wallet);
r.post('/wallet/topup', protect, authorize('customer'), c.payments.topup);

// ---------- Notifications ----------
r.get('/notifications', protect, c.notifications.list);
r.patch('/notifications/read-all', protect, c.notifications.markAllRead);
r.patch('/notifications/:id/read', protect, c.notifications.markRead);

// ---------- Admin ----------
const admin = Router();
admin.use(protect, authorize('admin'));
admin.get('/stats', c.admin.stats);
admin.get('/users', c.admin.users);
admin.patch('/users/:id/active', c.admin.setActive);
admin.get('/providers', c.admin.providers);
admin.patch('/providers/:id/review', c.admin.reviewProvider);
admin.get('/export/bookings.csv', c.admin.exportCsv);
admin.get('/export/report.pdf', c.admin.exportPdf);
r.use('/admin', admin);

export default r;
