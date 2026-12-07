import mongoose from 'mongoose';
import { z } from 'zod';
import Provider from '../models/Provider.js';
import Service from '../models/Service.js';
import User from '../models/User.js';
import Review from '../models/Review.js';
import { storeFile } from '../middleware/upload.js';
import { notifyAdmins } from '../services/notify.js';
import { ApiError, asyncHandler, escapeRegex, pagination, priceFor } from '../utils/helpers.js';

const present = (p) => {
  const o = p.toObject ? p.toObject() : p;
  return { ...o, price: o.service ? priceFor(o.service, o.yearsExperience) : null, verified: o.status === 'verified' };
};

export const list = asyncHandler(async (req, res) => {
  const { service, category, area, q, sort = 'rating', minRating } = req.query;
  const { page, limit, skip } = pagination(req.query, 12);
  const filter = { status: 'verified' };
  if (service) {
    const s = mongoose.isValidObjectId(service) ? await Service.findById(service) : await Service.findOne({ $or: [{ slug: service }, { legacyId: service }] });
    filter.service = s?._id || null;
  }
  if (category) filter.category = category;
  if (area) filter.areas = area;
  if (minRating) filter.ratingAvg = { $gte: Number(minRating) };
  if (q) {
    const ids = await User.find({ role: 'provider', name: new RegExp(escapeRegex(q), 'i') }).select('_id').limit(300).lean();
    filter.user = { $in: ids.map((u) => u._id) };
  }
  const sortBy = { rating: { ratingAvg: -1, ratingCount: -1 }, experience: { yearsExperience: -1 }, newest: { createdAt: -1 } }[sort] || { ratingAvg: -1 };
  const [items, total] = await Promise.all([
    Provider.find(filter).sort(sortBy).skip(skip).limit(limit).populate('service').populate('user', 'name avatarUrl area'),
    Provider.countDocuments(filter),
  ]);
  let out = items.map(present);
  if (sort === 'price') out = out.sort((a, b) => a.price - b.price);
  res.json({ items: out, total, page, pages: Math.ceil(total / limit) });
});

export const getOne = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Provider not found');
  const p = await Provider.findById(req.params.id).populate('service').populate('user', 'name avatarUrl area');
  if (!p) throw new ApiError(404, 'Provider not found');
  // Only verified providers are public. The provider themself or an admin may preview others.
  const viewer = req.user;
  const allowed = p.status === 'verified' || viewer?.role === 'admin' || String(viewer?._id) === String(p.user._id);
  if (!allowed) throw new ApiError(404, 'Provider not found');
  const dist = await Review.aggregate([{ $match: { provider: p._id } }, { $group: { _id: '$rating', count: { $sum: 1 } } }]);
  res.json({ provider: present(p), distribution: [5, 4, 3, 2, 1].map((r) => ({ rating: r, count: dist.find((d) => d._id === r)?.count || 0 })) });
});

export const mine = asyncHandler(async (req, res) => {
  const p = await Provider.findOne({ user: req.user._id }).populate('service');
  if (!p) throw new ApiError(404, 'Provider profile not found');
  res.json({ provider: present(p) });
});

const applySchema = z.object({
  serviceId: z.string().min(1, 'Choose the service you offer'),
  areas: z.string().min(1, 'Choose at least one area'), // comma-separated
  yearsExperience: z.coerce.number().min(0).max(60),
  bio: z.string().trim().max(600).optional().default(''),
  kinds: z.string().optional().default(''), // comma-separated, aligned with files
});

/** Provider applies (or re-applies) with documents. Multer parsed the files into req.files. */
export const apply = asyncHandler(async (req, res) => {
  const data = applySchema.parse(req.body);
  const p = await Provider.findOne({ user: req.user._id });
  if (!p) throw new ApiError(404, 'Provider profile not found');
  if (p.status === 'verified') throw new ApiError(409, 'You are already verified');
  const service = await Service.findById(data.serviceId);
  if (!service) throw new ApiError(400, 'Unknown service');
  const files = req.files || [];
  if (!files.length && !p.documents.length) throw new ApiError(400, 'Please upload at least one document (CNIC or certificate)');

  const kinds = data.kinds.split(',').map((s) => s.trim());
  for (let i = 0; i < files.length; i++) {
    const url = await storeFile(files[i], 'sahulat/providers');
    const kind = ['cnic', 'certificate', 'photo'].includes(kinds[i]) ? kinds[i] : 'other';
    p.documents.push({ kind, name: files[i].originalname, url });
  }
  Object.assign(p, {
    service: service._id,
    category: service.category,
    areas: data.areas.split(',').map((s) => s.trim()).filter(Boolean),
    yearsExperience: data.yearsExperience,
    bio: data.bio,
    status: 'pending',
    rejectionReason: undefined,
  });
  await p.save();
  await notifyAdmins({ title: 'New provider application', body: `${req.user.name} applied to offer ${service.name}`, type: 'provider', link: '/admin/providers' });
  res.json({ provider: present(await p.populate('service')) });
});
