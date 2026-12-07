import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

export const signToken = (user) => jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpires });

/** Verifies the JWT and loads the *current* user (role comes from the DB, never from the token). */
export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw new ApiError(401, 'Please log in to continue');
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in again');
  }
  const user = await User.findById(payload.id);
  if (!user || !user.isActive) throw new ApiError(401, 'Account not available');
  req.user = user;
  next();
});

/** Role gate: authorize('admin'), authorize('provider', 'admin') ... */
export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to do that'));
  }
  next();
};
