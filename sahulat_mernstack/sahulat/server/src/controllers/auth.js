import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import User from '../models/User.js';
import Provider from '../models/Provider.js';
import Notification from '../models/Notification.js';
import WalletTx from '../models/WalletTx.js';
import { config } from '../config.js';
import { signToken } from '../middleware/auth.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Za-z]/, 'Password needs at least one letter')
  .regex(/\d/, 'Password needs at least one number');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password,
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  area: z.string().trim().max(60).optional().or(z.literal('')),
  role: z.enum(['customer', 'provider', 'admin']).default('customer'),
  inviteCode: z.string().trim().optional(),
});

const safeEqual = (a = '', b = '') => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

async function session(user) {
  const out = user.toSafe ? user.toSafe() : user;
  let provider = null;
  if (user.role === 'provider') provider = await Provider.findOne({ user: user._id }).populate('service');
  const unread = await Notification.countDocuments({ user: user._id, read: false });
  return { token: signToken(user), user: out, provider, unread };
}

export const register = asyncHandler(async (req, res) => {
  const data = registerSchema.parse(req.body);
  // Admin accounts can only be created with the invite code (checked on the server).
  if (data.role === 'admin' && !safeEqual(data.inviteCode, config.adminInviteCode)) {
    throw new ApiError(403, 'Invalid admin invite code');
  }
  if (await User.exists({ email: data.email })) throw new ApiError(409, 'An account with this email already exists');

  const passwordHash = await bcrypt.hash(data.password, 10);
  const user = await User.create({
    name: data.name,
    email: data.email,
    phone: data.phone || undefined,
    area: data.area || undefined,
    role: data.role,
    passwordHash,
    walletBalance: data.role === 'customer' ? config.welcomeBonus : 0,
  });

  if (data.role === 'customer') {
    await WalletTx.create({ user: user._id, type: 'credit', amount: config.welcomeBonus, reason: 'welcome', note: 'Welcome bonus (simulated)', balanceAfter: config.welcomeBonus });
  }
  if (data.role === 'provider') await Provider.create({ user: user._id, status: 'incomplete' });

  res.status(201).json(await session(user));
});

export const login = asyncHandler(async (req, res) => {
  const { email, password: pw } = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) }).parse(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for unknown email and wrong password (no account enumeration)
  if (user && !user.passwordHash) throw new ApiError(400, 'This account uses Google sign-in. Please use the "Continue with Google" button');
  if (!user || !(await bcrypt.compare(pw, user.passwordHash))) throw new ApiError(401, 'Incorrect email or password');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated');
  res.json(await session(user));
});

export const me = asyncHandler(async (req, res) => {
  const s = await session(req.user);
  res.json(s);
});

/**
 * Sign in / sign up with Google.
 * The browser gets a Google *access token* (popup, Google Identity Services). We never trust the browser:
 *  1. ask Google who the token belongs to and which app (client id) it was issued for → must be OUR client id
 *  2. read the verified e-mail + name + photo from Google
 *  3. log the matching user in, or create a new customer/provider account
 * Admin accounts can never be created through Google (they need the invite code).
 */
const googleSchema = z.object({ accessToken: z.string().min(10), role: z.enum(['customer', 'provider']).default('customer') });

export const google = asyncHandler(async (req, res) => {
  if (!config.googleClientId) throw new ApiError(503, 'Google sign-in is not configured on the server (set GOOGLE_CLIENT_ID)');
  const { accessToken, role } = googleSchema.parse(req.body);

  const [infoRes, profileRes] = await Promise.all([
    fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`),
    fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${accessToken}` } }),
  ]);
  if (!infoRes.ok || !profileRes.ok) throw new ApiError(401, 'Google could not verify your sign-in. Please try again');
  const info = await infoRes.json();
  const profile = await profileRes.json();
  if (info.aud !== config.googleClientId && info.azp !== config.googleClientId) throw new ApiError(401, 'This Google sign-in was not issued for Sahulat');
  if (!profile.email || !(profile.email_verified === true || profile.email_verified === 'true')) throw new ApiError(401, 'Your Google email is not verified');

  const email = String(profile.email).toLowerCase();
  let user = await User.findOne({ email }).select('+passwordHash');
  if (user) {
    if (!user.isActive) throw new ApiError(403, 'This account has been deactivated');
    if (!user.googleId) user.googleId = profile.sub;
    if (!user.avatarUrl && profile.picture) user.avatarUrl = profile.picture;
    await user.save();
  } else {
    user = await User.create({
      name: (profile.name || email.split('@')[0]).slice(0, 80),
      email,
      role,
      googleId: profile.sub,
      authProvider: 'google',
      avatarUrl: profile.picture,
      walletBalance: role === 'customer' ? config.welcomeBonus : 0,
    });
    if (role === 'customer') {
      await WalletTx.create({ user: user._id, type: 'credit', amount: config.welcomeBonus, reason: 'welcome', note: 'Welcome bonus (simulated)', balanceAfter: config.welcomeBonus });
    }
    if (role === 'provider') await Provider.create({ user: user._id, status: 'incomplete' });
  }
  res.json(await session(user));
});
