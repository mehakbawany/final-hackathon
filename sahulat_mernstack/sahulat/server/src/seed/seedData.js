/**
 * Seeds MongoDB from the Sahulat Data Pack (server/src/data/*.csv) and creates demo accounts.
 * Used by:  npm run seed (CLI, see seed.js)  and  ensureSeed.js (automatic first-run import).
 * Every seeded account uses the password in DEMO_PASSWORD (default Sahulat@123).
 */
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { parse } from 'csv-parse/sync';
import { fileURLToPath } from 'url';
import { config } from '../config.js';
import User from '../models/User.js';
import Service from '../models/Service.js';
import Provider from '../models/Provider.js';
import Booking from '../models/Booking.js';
import BookingEvent from '../models/BookingEvent.js';
import Payment from '../models/Payment.js';
import Review from '../models/Review.js';
import Availability from '../models/Availability.js';
import Notification from '../models/Notification.js';
import WalletTx from '../models/WalletTx.js';
import Counter from '../models/Counter.js';
import { SLOTS, priceFor, slotToDate } from '../utils/helpers.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(__dirname, '../data');
const csv = (name) => parse(fs.readFileSync(path.join(DATA, name)), { columns: true, skip_empty_lines: true, trim: true });
const ID = () => new mongoose.Types.ObjectId();
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const chunk = async (Model, docs, size = 1000) => {
  for (let i = 0; i < docs.length; i += size) await Model.insertMany(docs.slice(i, i + size), { ordered: false });
};
const ICONS = { S001: 'snowflake', S002: 'zap', S003: 'droplets', S004: 'sparkles', S005: 'hammer', S006: 'bug', S007: 'stethoscope', S008: 'test-tube', S009: 'activity', S010: 'smile', S011: 'lightbulb', S012: 'smartphone', S013: 'wifi', S014: 'flame', S015: 'calculator', S016: 'book-open', S017: 'code' };

// Deterministic pseudo-random so every seed run produces the same demo data
let seedN = 20261206;
const rnd = () => ((seedN = (seedN * 1664525 + 1013904223) % 4294967296) / 4294967296);

export async function seedDatabase({ log = console.log } = {}) {
  log('Resetting collections…');
  await Promise.all([User, Service, Provider, Booking, Payment, Review, Availability, Notification, WalletTx, Counter].map((M) => M.deleteMany({})));
await BookingEvent.collection.deleteMany({});
  await mongoose.syncIndexes();

  const hash = await bcrypt.hash(config.demoPassword, 10);

  // ---- Services ----
  const services = csv('services.csv').map((r) => ({ _id: ID(), legacyId: r.service_id, category: r.category, name: r.service_name, slug: slug(r.service_name), minPrice: +r.min_price_pkr, maxPrice: +r.max_price_pkr, icon: ICONS[r.service_id] }));
  await Service.insertMany(services);
  const svcByLegacy = Object.fromEntries(services.map((s) => [s.legacyId, s]));

  // ---- Users: admin, customers, providers ----
  const admin = { _id: ID(), name: 'Sahulat Admin', email: 'admin@sahulat.pk', role: 'admin', passwordHash: hash, phone: '0300-0000001', area: 'Saddar' };
  const customers = csv('customers.csv').map((r) => ({
    _id: ID(), legacyId: r.customer_id, name: r.full_name, gender: r.gender,
    email: r.customer_id === 'C00001' ? 'customer@sahulat.pk' : r.email.toLowerCase(),
    phone: r.phone, area: r.area, city: r.city, language: r.preferred_language, role: 'customer', passwordHash: hash,
    walletBalance: r.customer_id === 'C00001' ? 25000 : 3000, createdAt: new Date(r.signup_date),
  }));
  const provRows = csv('providers.csv');
  // Demo provider = the busiest verified provider with a good rating
  const bookingRows = csv('bookings.csv');
  const counts = {};
  bookingRows.forEach((b) => (counts[b.provider_id] = (counts[b.provider_id] || 0) + 1));
  const demoProvLegacy = provRows.filter((p) => p.verified === 'True' && +p.rating_avg >= 4.3).sort((a, b) => counts[b.provider_id] - counts[a.provider_id])[0].provider_id;

  const provUsers = provRows.map((r) => ({
    _id: ID(), legacyId: r.provider_id, name: r.provider_name,
    email: r.provider_id === demoProvLegacy ? 'provider@sahulat.pk' : `${slug(r.provider_name)}.${r.provider_id.toLowerCase()}@sahulat.pk`,
    role: 'provider', passwordHash: hash, area: r.areas_served.split(';')[0], phone: `03${Math.floor(10 + rnd() * 40)}-${String(Math.floor(rnd() * 9e6) + 1e6)}`,
    walletBalance: r.provider_id === demoProvLegacy ? 18500 : 0, createdAt: new Date(r.joined_date),
  }));
  // A provider who just applied and is waiting for admin approval (demo of the verification flow)
  const pendingUser = { _id: ID(), name: 'Hina Farooq', email: 'newprovider@sahulat.pk', role: 'provider', passwordHash: hash, area: 'Gulshan-e-Iqbal', phone: '0321-5550199' };
  await chunk(User, [admin, ...customers, ...provUsers, pendingUser]);
  const custByLegacy = Object.fromEntries(customers.map((c) => [c.legacyId, c]));

  // ---- Providers ----
  const reviewRows = csv('reviews.csv');
  const bookingById = Object.fromEntries(bookingRows.map((b) => [b.booking_id, b]));
  const ratingCount = {};
  reviewRows.forEach((r) => { const b = bookingById[r.booking_id]; if (b) ratingCount[b.provider_id] = (ratingCount[b.provider_id] || 0) + 1; });

  const providers = provRows.map((r, i) => {
    const svc = svcByLegacy[r.service_id];
    const verified = r.verified === 'True';
    return {
      _id: ID(), legacyId: r.provider_id, user: provUsers[i]._id, service: svc._id, category: r.category,
      areas: r.areas_served.split(';'), yearsExperience: +r.years_experience, status: verified ? 'verified' : 'pending',
      verifiedAt: verified ? new Date(r.joined_date) : undefined, ratingAvg: +r.rating_avg, ratingCount: ratingCount[r.provider_id] || 0,
      bio: `${svc.name} specialist serving ${r.areas_served.split(';').slice(0, 3).join(', ')}. ${r.years_experience}+ years of experience.`,
      createdAt: new Date(r.joined_date),
      documents: verified ? [] : [{ kind: 'cnic', name: 'cnic-front.svg', url: '/api/public/sample/cnic.svg' }, { kind: 'certificate', name: 'certificate.svg', url: '/api/public/sample/certificate.svg' }],
    };
  });
  const pendingProv = { _id: ID(), user: pendingUser._id, service: svcByLegacy.S004._id, category: 'Home Services', areas: ['Gulshan-e-Iqbal', 'Gulistan-e-Johar', 'North Nazimabad'], yearsExperience: 4, status: 'pending', bio: 'Deep-cleaning and sofa/carpet care for apartments and bungalows.', documents: [{ kind: 'cnic', name: 'cnic-front.svg', url: '/api/public/sample/cnic.svg' }, { kind: 'certificate', name: 'certificate.svg', url: '/api/public/sample/certificate.svg' }] };
  await Provider.insertMany([...providers, pendingProv]);
  const provByLegacy = Object.fromEntries(providers.map((p) => [p.legacyId, p]));
  const provSvcByLegacy = Object.fromEntries(provRows.map((p) => [p.provider_id, svcByLegacy[p.service_id]]));

  // ---- Bookings (+ immutable status history) ----
  const sorted = [...bookingRows].sort((a, b) => a.booked_at.localeCompare(b.booked_at));
  const seq = {};
  const bookings = [];
  const events = [];
  const bookingIdByLegacy = {};
  const addHours = (d, h) => new Date(d.getTime() + h * 36e5);
  const flows = { Pending: ['Requested'], 'In Progress': ['Requested', 'Accepted', 'On the way', 'In Progress'], Completed: ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'], Cancelled: ['Requested', 'Cancelled'], 'No-show': ['Requested', 'Accepted', 'Cancelled'] };
  sorted.forEach((r, i) => {
    const cust = custByLegacy[r.customer_id];
    const prov = provByLegacy[r.provider_id];
    if (!cust || !prov) return; // orphan guard
    const svc = svcByLegacy[r.service_id];
    const created = new Date(r.booked_at.replace(' ', 'T') + '+05:00');
    const year = created.getFullYear();
    seq[year] = (seq[year] || 0) + 1;
    const status = r.status === 'Pending' ? 'Requested' : r.status === 'No-show' ? 'Cancelled' : r.status;
    const slot = SLOTS[Math.floor(rnd() * SLOTS.length)];
    const b = {
      _id: ID(), legacyId: r.booking_id, trackingNo: `SH-${year}-${String(seq[year]).padStart(4, '0')}`, customer: cust._id, provider: prov._id, service: svc._id,
      serviceName: svc.name, category: svc.category, area: r.area, address: `House ${1 + Math.floor(rnd() * 480)}, ${r.area}, Karachi`,
      date: r.scheduled_for, slot, scheduledFor: slotToDate(r.scheduled_for, slot), price: +r.quoted_price_pkr, status, channel: r.channel,
      noShow: r.status === 'No-show', cancelledBy: status === 'Cancelled' ? (r.status === 'No-show' ? 'admin' : 'customer') : null, createdAt: created, updatedAt: addHours(created, 6),
    };
    bookings.push(b);
    bookingIdByLegacy[r.booking_id] = b;
    (flows[r.status] || ['Requested']).forEach((st, k) => {
      events.push({ booking: b._id, status: st, byRole: st === 'Requested' || (st === 'Cancelled' && r.status !== 'No-show') ? 'customer' : st === 'Cancelled' ? 'admin' : 'provider', note: st === 'Cancelled' && r.status === 'No-show' ? 'No-show: provider did not arrive (auto-flagged)' : undefined, at: addHours(created, k * 1.5) });
    });
  });
  await chunk(Booking, bookings.map((b) => ({ ...b })), 1000);
  await chunk(BookingEvent, events, 2000);
  await Counter.insertMany(Object.entries(seq).map(([y, n]) => ({ _id: `booking-${y}`, seq: n })));

  // ---- Payments ----
  const payments = [];
  const paidBookings = new Set();
  csv('payments.csv').forEach((r) => {
    const b = bookingIdByLegacy[r.booking_id];
    if (!b || paidBookings.has(b._id.toString())) return;
    paidBookings.add(b._id.toString());
    payments.push({ _id: ID(), legacyId: r.payment_id, booking: b._id, user: b.customer, amount: +r.amount_pkr, method: r.method, status: 'success', paidAt: new Date(r.paid_at.replace(' ', 'T') + '+05:00'), flaggedFraud: r.is_flagged_fraud === '1', receiptNo: `RC-${b.trackingNo.slice(3)}-${r.payment_id.slice(-3)}` });
  });
  await chunk(Payment, payments);
  await Booking.updateMany({ _id: { $in: [...paidBookings].map((x) => new mongoose.Types.ObjectId(x)) } }, { $set: { paymentStatus: 'paid', payoutDone: true } });

  // ---- Reviews ----
  const reviews = [];
  const reviewedIds = [];
  reviewRows.forEach((r) => {
    const b = bookingIdByLegacy[r.booking_id];
    if (!b) return;
    reviews.push({ booking: b._id, customer: b.customer, provider: b.provider, rating: +r.rating, comment: r.comment, createdAt: new Date(r.reviewed_at) });
    reviewedIds.push(b._id);
  });
  await chunk(Review, reviews);
  await Booking.updateMany({ _id: { $in: reviewedIds } }, { $set: { reviewed: true } });

  // ---- Availability: data pack (6–12 Dec 2026) + generated slots up to 31 Dec so booking always works ----
  const avail = new Map();
  const put = (pid, date, slot) => avail.set(`${pid}|${date}|${slot}`, { provider: pid, date, slot, booking: null });
  csv('provider_availability.csv').forEach((r) => { const p = provByLegacy[r.provider_id]; if (p) put(p._id, r.date, r.slot); });
  providers.filter((p) => p.status === 'verified').forEach((p) => {
    for (let d = 13; d <= 31; d++) {
      const date = `2026-12-${String(d).padStart(2, '0')}`;
      SLOTS.forEach((s) => rnd() < 0.5 && put(p._id, date, s));
    }
  });
  const demoProv = provByLegacy[demoProvLegacy];
  for (let d = 6; d <= 31; d++) SLOTS.slice(0, 5).forEach((s) => put(demoProv._id, `2026-12-${String(d).padStart(2, '0')}`, s));
  await chunk(Availability, [...avail.values()]);

  // ---- Live demo bookings for the demo customer ↔ demo provider (so dashboards are alive) ----
  const demoCust = custByLegacy.C00001;
  const demoSvc = provSvcByLegacy[demoProvLegacy];
  const demoProvDoc = provRows.find((p) => p.provider_id === demoProvLegacy);
  const price = priceFor(demoSvc, +demoProvDoc.years_experience);
  const mk = async (offsetDays, slot, status, paid, label) => {
    const date = new Date(Date.now() + offsetDays * 864e5).toISOString().slice(0, 10);
    const y = new Date().getFullYear();
    const s = (seq[y] = (seq[y] || 0) + 1);
    const created = new Date(Date.now() - 3 * 36e5);
    const b = { _id: ID(), trackingNo: `SH-${y}-${String(s).padStart(4, '0')}`, customer: demoCust._id, provider: demoProv._id, service: demoSvc._id, serviceName: demoSvc.name, category: demoSvc.category, area: demoCust.area, address: `House 21, Street 4, ${demoCust.area}, Karachi`, notes: label, date, slot, scheduledFor: slotToDate(date, slot), price, status, paymentStatus: paid ? 'paid' : 'unpaid', channel: 'App', createdAt: created };
    await Booking.create(b);
    await Availability.updateOne({ provider: demoProv._id, date, slot }, { $set: { booking: b._id } }, { upsert: true });
    const path_ = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'];
    for (let k = 0; k <= path_.indexOf(status); k++) await BookingEvent.create({ booking: b._id, status: path_[k], byRole: k === 0 ? 'customer' : 'provider', at: new Date(created.getTime() + k * 20 * 6e4) });
    if (paid) await Payment.create({ booking: b._id, user: demoCust._id, amount: price, method: 'Sahulat Wallet', status: 'success', paidAt: new Date(), receiptNo: `RC-${b.trackingNo.slice(3)}-DEMO`, idempotencyKey: `seed-${b._id}` });
    return b;
  };
  await mk(1, '11:00', 'Requested', false, 'Please call when you arrive.');
  await mk(1, '15:00', 'Accepted', true, 'Gate code 4471');
  await mk(0, '19:00', 'On the way', true, 'Second floor, blue gate.');
  const done = await mk(-1, '09:00', 'Completed', true, 'Thank you!');
  await Counter.updateOne({ _id: `booking-${new Date().getFullYear()}` }, { $set: { seq: seq[new Date().getFullYear()] } }, { upsert: true });

  // ---- Wallet + notifications for demo users ----
  await WalletTx.create([{ user: demoCust._id, type: 'credit', amount: 25000, reason: 'welcome', note: 'Welcome bonus (simulated)', balanceAfter: 25000 }]);
  const provUser = provUsers.find((u) => u.legacyId === demoProvLegacy);
  await Notification.create([
    { user: demoCust._id, title: 'Welcome to Sahulat 👋', body: 'Book a service, pay from your wallet and watch it happen live.', type: 'info', link: '/services' },
    { user: demoCust._id, title: 'Your SH booking is on the way', body: 'Your provider is heading to your address.', type: 'booking', link: '/app/bookings' },
    { user: provUser._id, title: 'New job request', body: `${demoSvc.name} in ${demoCust.area}`, type: 'booking', link: '/app/jobs' },
    { user: admin._id, title: 'New provider application', body: 'Hina Farooq applied to offer Deep Cleaning', type: 'provider', link: '/admin/providers' },
  ]);
  void done;

  const summary = { services: services.length, customers: customers.length, providers: providers.length, bookings: bookings.length, payments: payments.length, reviews: reviews.length, slots: avail.size, demoProvider: demoProvDoc.provider_name };
  log(`✓ Seeded ${summary.services} services, ${summary.customers} customers, ${summary.providers} providers, ${summary.bookings} bookings, ${summary.payments} payments, ${summary.reviews} reviews, ${summary.slots} slots`);
  return summary;
}
