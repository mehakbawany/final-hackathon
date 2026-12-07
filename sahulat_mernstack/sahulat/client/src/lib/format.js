import { getLang, t } from './i18n.js';
const LOC = () => (getLang() === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB');
export const pkr = (n) => (getLang() === 'ur' ? `${Number(n || 0).toLocaleString('en-PK')} روپے` : `Rs ${Number(n || 0).toLocaleString('en-PK')}`);

const TZ = 'Asia/Karachi';
export const fmtDate = (d, opts) => (d ? new Intl.DateTimeFormat(LOC(), { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', ...opts }).format(new Date(d)) : '—');
export const fmtTime = (d) => (d ? new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(d)) : '—');
export const fmtDateTime = (d) => (d ? `${fmtDate(d)} · ${fmtTime(d)}` : '—');
export const slotLabel = (slot) => {
  const [h, m] = slot.split(':').map(Number);
  const ap = getLang() === 'ur' ? (h < 12 ? 'صبح' : h < 17 ? 'دوپہر' : 'شام') : h < 12 ? 'AM' : 'PM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`;
};
export const dayLabel = (iso) => new Intl.DateTimeFormat(LOC(), { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(`${iso}T00:00:00Z`));

export const todayISO = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
export const addDaysISO = (iso, n) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const timeAgo = (d) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(d)) / 1000));
  const ur = getLang() === 'ur';
  if (s < 60) return ur ? 'ابھی' : 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return ur ? `${m} منٹ پہلے` : `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return ur ? `${h} گھنٹے پہلے` : `${h}h ago`;
  const dd = Math.floor(h / 24);
  return dd < 30 ? (ur ? `${dd} دن پہلے` : `${dd}d ago`) : fmtDate(d);
};

export const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`);

export const AREAS = ['Clifton', 'DHA', 'Gulshan-e-Iqbal', 'Gulistan-e-Johar', 'North Nazimabad', 'Nazimabad', 'PECHS', 'Saddar', 'Korangi', 'Malir', 'Lyari', 'FB Area'];

export const STATUS_FLOW = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'];
export const ALL_STATUSES = [...STATUS_FLOW, 'Rejected', 'Cancelled'];
export const SLOTS = ['09:00', '11:00', '13:00', '15:00', '17:00', '19:00'];
export const CATEGORIES = ['Home Services', 'Health', 'Bills & Top-ups', 'Education'];

// Category → accent colour token (used for cards, stickers, charts)
export const CAT_COLOR = { 'Home Services': 'marigold', Health: 'rose', 'Bills & Top-ups': 'sky', Education: 'peacock' };
export const CAT_HEX = { 'Home Services': '#FFB81C', Health: '#FF6FA3', 'Bills & Top-ups': '#4AA8FF', Education: '#0E8C7F' };
export const STATUS_HEX = { Requested: '#4AA8FF', Accepted: '#FFB81C', 'On the way': '#FF6FA3', 'In Progress': '#0E8C7F', Completed: '#2E9E5B', Rejected: '#E63B2E', Cancelled: '#E63B2E' };
