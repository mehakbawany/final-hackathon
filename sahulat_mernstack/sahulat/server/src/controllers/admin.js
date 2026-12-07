import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import { z } from 'zod';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import Provider from '../models/Provider.js';
import User from '../models/User.js';
import { config } from '../config.js';
import { notify } from '../services/notify.js';
import { listFilter } from './bookings.js';
import { ApiError, asyncHandler, escapeRegex, pagination } from '../utils/helpers.js';

const dateMatch = (field, from, to) => {
  if (!from && !to) return {};
  const m = {};
  if (from) m.$gte = new Date(from);
  if (to) m.$lte = new Date(new Date(to).getTime() + 864e5 - 1);
  return { [field]: m };
};

async function buildStats({ from, to }) {
  const bm = dateMatch('createdAt', from, to);
  const pm = { status: 'success', flaggedFraud: false, ...dateMatch('paidAt', from, to) };
  const group = (key) => Booking.aggregate([{ $match: bm }, { $group: { _id: key, count: { $sum: 1 } } }, { $sort: { count: -1 } }]);

  const [byStatus, byCategory, byArea, revenueAgg, monthly, monthlyRevenue, totals, topProviders, byMethod] = await Promise.all([
    group('$status'),
    group('$category'),
    group('$area'),
    Payment.aggregate([{ $match: pm }, { $group: { _id: null, gross: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Booking.aggregate([{ $match: bm }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Payment.aggregate([{ $match: pm }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } }, revenue: { $sum: '$amount' } } }, { $sort: { _id: 1 } }]),
    Promise.all([
      User.countDocuments({ role: 'customer' }),
      Provider.countDocuments({ status: 'verified' }),
      Provider.countDocuments({ status: 'pending' }),
      Payment.countDocuments({ flaggedFraud: true }),
      Booking.countDocuments(bm),
    ]),
    Booking.aggregate([
      { $match: { ...bm, status: 'Completed' } },
      { $group: { _id: '$provider', completed: { $sum: 1 }, earned: { $sum: '$price' } } },
      { $sort: { completed: -1 } },
      { $limit: 5 },
      { $lookup: { from: 'providers', localField: '_id', foreignField: '_id', as: 'p' } },
      { $unwind: '$p' },
      { $lookup: { from: 'users', localField: 'p.user', foreignField: '_id', as: 'u' } },
      { $unwind: '$u' },
      { $project: { name: '$u.name', category: '$p.category', rating: '$p.ratingAvg', completed: 1, earned: 1 } },
    ]),
    Payment.aggregate([{ $match: pm }, { $group: { _id: '$method', amount: { $sum: '$amount' }, count: { $sum: 1 } } }, { $sort: { amount: -1 } }]),
  ]);

  const gross = revenueAgg[0]?.gross || 0;
  return {
    totals: { customers: totals[0], providers: totals[1], pendingProviders: totals[2], flaggedPayments: totals[3], bookings: totals[4] },
    revenue: { gross, commission: Math.round(gross * config.commissionRate), payments: revenueAgg[0]?.count || 0, simulated: true },
    byStatus: byStatus.map((x) => ({ name: x._id, count: x.count })),
    byCategory: byCategory.map((x) => ({ name: x._id, count: x.count })),
    byArea: byArea.map((x) => ({ name: x._id, count: x.count })),
    byMethod: byMethod.map((x) => ({ name: x._id, amount: x.amount, count: x.count })),
    monthly: monthly.map((x) => ({ month: x._id, bookings: x.count, revenue: monthlyRevenue.find((r) => r._id === x._id)?.revenue || 0 })),
    topProviders,
  };
}

export const stats = asyncHandler(async (req, res) => res.json(await buildStats(req.query)));

export const users = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 15);
  const f = {};
  if (req.query.role) f.role = req.query.role;
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(req.query.q), 'i');
    f.$or = [{ name: rx }, { email: rx }];
  }
  const [items, total] = await Promise.all([User.find(f).sort({ createdAt: -1 }).skip(skip).limit(limit).lean({ virtuals: false }), User.countDocuments(f)]);
  res.json({ items: items.map(({ passwordHash, ...u }) => u), total, page, pages: Math.ceil(total / limit) });
});

export const setActive = asyncHandler(async (req, res) => {
  const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);
  if (String(req.user._id) === req.params.id) throw new ApiError(400, 'You cannot deactivate your own account');
  const u = await User.findByIdAndUpdate(req.params.id, { isActive }, { new: true });
  if (!u) throw new ApiError(404, 'User not found');
  res.json({ user: u.toSafe() });
});

export const providers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query, 15);
  const f = {};
  if (req.query.status) f.status = req.query.status;
  if (req.query.q) {
    const ids = await User.find({ role: 'provider', name: new RegExp(escapeRegex(req.query.q), 'i') }).select('_id').limit(300).lean();
    f.user = { $in: ids.map((u) => u._id) };
  }
  const order = { pending: 0, incomplete: 3, rejected: 2, verified: 1 };
  const [items, total, counts] = await Promise.all([
    Provider.find(f).sort({ updatedAt: -1 }).skip(skip).limit(limit).populate('service').populate('user', 'name email phone avatarUrl area'),
    Provider.countDocuments(f),
    Provider.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  // pending applications float to the top of the page
  items.sort((a, b) => order[a.status] - order[b.status]);
  res.json({ items, total, page, pages: Math.ceil(total / limit), counts: Object.fromEntries(counts.map((c) => [c._id, c.count])) });
});

export const reviewProvider = asyncHandler(async (req, res) => {
  const { action, reason } = z.object({ action: z.enum(['verify', 'reject']), reason: z.string().trim().max(300).optional() }).parse(req.body);
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Provider not found');
  const p = await Provider.findById(req.params.id).populate('user', 'name');
  if (!p) throw new ApiError(404, 'Provider not found');
  if (p.status === 'incomplete') throw new ApiError(409, 'This provider has not submitted an application yet');
  if (action === 'reject' && !reason) throw new ApiError(400, 'Please give a reason so the provider can fix the issue');
  if (action === 'verify') {
    p.status = 'verified';
    p.verifiedAt = new Date();
    p.verifiedBy = req.user._id;
    p.rejectionReason = undefined;
  } else {
    p.status = 'rejected';
    p.rejectionReason = reason;
  }
  await p.save();
  await notify(p.user._id, {
    title: action === 'verify' ? 'You are verified ✓' : 'Application needs changes',
    body: action === 'verify' ? 'Customers can now see your Verified badge and book you.' : reason,
    type: 'provider',
    link: '/app/verification',
  });
  res.json({ provider: p });
});

const csvCell = (v) => {
  let s = v instanceof Date ? v.toISOString() : v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise spreadsheet formula injection
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const exportCsv = asyncHandler(async (req, res) => {
  const filter = await listFilter(req);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="sahulat-bookings-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.write('\ufefftracking_no,created_at,scheduled_for,service,category,area,status,payment_status,price_pkr,channel\n');
  const cursor = Booking.find(filter).sort({ createdAt: -1 }).limit(20000).lean().cursor();
  for await (const b of cursor) {
    res.write([b.trackingNo, b.createdAt, b.scheduledFor, b.serviceName, b.category, b.area, b.status, b.paymentStatus, b.price, b.channel].map(csvCell).join(',') + '\n');
  }
  res.end();
});

export const exportPdf = asyncHandler(async (req, res) => {
  const s = await buildStats(req.query);
  const doc = new PDFDocument({ margin: 48, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="sahulat-report-${new Date().toISOString().slice(0, 10)}.pdf"`);
  doc.pipe(res);

  const ink = '#17130F';
  doc.rect(0, 0, 595, 96).fill('#FFB81C');
  doc.fillColor(ink).font('Helvetica-Bold').fontSize(26).text('Sahulat', 48, 28);
  doc.font('Helvetica').fontSize(11).text('Marketplace report', 48, 60);
  doc.fontSize(10).text(`Generated ${new Date().toLocaleString('en-GB', { timeZone: 'Asia/Karachi' })} PKT`, 340, 38, { align: 'right', width: 207 });
  doc.text(`Range: ${req.query.from || 'all time'} → ${req.query.to || 'today'}`, 340, 54, { align: 'right', width: 207 });
  doc.y = 120;

  const kpi = (label, value, x) => {
    doc.fillColor('#6B6257').font('Helvetica').fontSize(9).text(label.toUpperCase(), x, 120);
    doc.fillColor(ink).font('Helvetica-Bold').fontSize(18).text(value, x, 134);
  };
  kpi('Bookings', s.totals.bookings.toLocaleString(), 48);
  kpi('Gross revenue (simulated)', `Rs ${s.revenue.gross.toLocaleString()}`, 160);
  kpi('Commission (10%)', `Rs ${s.revenue.commission.toLocaleString()}`, 340);
  kpi('Verified providers', s.totals.providers.toLocaleString(), 470);
  doc.y = 180;

  const table = (title, rows, valueLabel = 'Bookings') => {
    if (doc.y > 700) doc.addPage();
    doc.fillColor(ink).font('Helvetica-Bold').fontSize(13).text(title, 48, doc.y + 8);
    doc.moveDown(0.4);
    const max = Math.max(...rows.map((r) => r.count), 1);
    rows.slice(0, 14).forEach((r) => {
      if (doc.y > 760) doc.addPage();
      const y = doc.y;
      doc.font('Helvetica').fontSize(10).fillColor(ink).text(r.name || '—', 48, y, { width: 150 });
      doc.rect(205, y + 2, (300 * r.count) / max, 9).fill('#E63B2E');
      doc.fillColor(ink).text(r.count.toLocaleString(), 512, y, { width: 40, align: 'right' });
      doc.y = y + 16;
    });
    doc.fillColor('#6B6257').fontSize(8).text(valueLabel, 48, doc.y, { width: 500 });
    doc.moveDown(0.5);
  };
  table('Bookings by status', s.byStatus);
  table('Bookings by category', s.byCategory);
  table('Bookings by area', s.byArea);
  doc.end();
});
