import Notification from '../models/Notification.js';
import User from '../models/User.js';

/**
 * Stores a notification in MongoDB. The browser picks it up within a few seconds through
 * GET /api/live/poll (see controllers/live.js) — no WebSocket needed, so this works on Vercel.
 */
export async function notify(userId, { title, body, type = 'info', link, booking }) {
  return Notification.create({ user: userId, title, body, type, link, booking });
}

export async function notifyAdmins(payload) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id').lean();
  await Promise.all(admins.map((a) => notify(a._id, payload)));
}
