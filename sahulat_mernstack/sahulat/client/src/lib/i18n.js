import { useSelector } from 'react-redux';
import { UR, PATTERNS } from './ur.js';

/**
 * Tiny dictionary i18n.
 *  - t('Book now')                      → English text IS the key; the Urdu translation lives in lib/ur.js
 *  - t('nav.services')                  → older dotted keys keep working (dict below)
 *  - t('Hello {name}', { name: 'Ali' }) → simple {placeholders}
 * Anything missing from the Urdu dictionary falls back to the English text, so nothing ever shows a raw key.
 *
 * `t` is a plain function (not a hook) that reads the current language from a module variable.
 * App.jsx re-renders the whole tree when the language changes, so every page switches at once.
 */
const dict = {
  en: {
    'nav.services': 'Services', 'nav.providers': 'Providers', 'nav.help': 'Help', 'nav.dashboard': 'Dashboard', 'nav.login': 'Log in', 'nav.join': 'Get started',
    'nav.wallet': 'Wallet', 'nav.profile': 'Profile', 'nav.logout': 'Log out', 'nav.notifications': 'Notifications', 'nav.bookings': 'My bookings', 'nav.jobs': 'Jobs',
    'hero.eyebrow': 'Karachi · live now', 'hero.title1': 'Ghar ka har kaam,', 'hero.title2': 'ek tap mein.',
    'hero.sub': 'Book AC repair, doctors, bill payments and tutors from verified Karachi providers. Pay from your wallet. Watch your job arrive — live.',
    'hero.cta': 'Find a provider', 'hero.cta2': 'Become a provider', 'hero.search': 'What do you need today?', 'hero.area': 'Your area',
    'sec.cats': 'Everything the house needs', 'sec.how': 'How it works', 'sec.live': 'Watch it arrive', 'sec.top': 'Top-rated, verified', 'sec.voices': 'Karachi talks', 'sec.faq': 'Quick answers',
    'common.book': 'Book now', 'common.view': 'View', 'common.save': 'Save changes', 'common.cancel': 'Cancel', 'common.back': 'Back', 'common.next': 'Next', 'common.loading': 'Loading…',
    'common.empty': 'Nothing here yet', 'common.search': 'Search', 'common.verified': 'Verified', 'common.from': 'from', 'common.all': 'All',
    'auth.login': 'Welcome back', 'auth.loginSub': 'Log in to book, track and pay.', 'auth.email': 'Email', 'auth.password': 'Password', 'auth.submit': 'Log in',
    'auth.register': 'Create your account', 'auth.registerSub': 'Takes under a minute. Rs 5,000 welcome wallet credit for customers.', 'auth.name': 'Full name', 'auth.phone': 'Phone',
    'auth.noAccount': 'New to Sahulat?', 'auth.haveAccount': 'Already have an account?', 'auth.demo': 'Try a demo account', 'auth.iam': 'I am a…', 'auth.customer': 'Customer', 'auth.provider': 'Provider', 'auth.admin': 'Admin',
    'st.Requested': 'Requested', 'st.Accepted': 'Accepted', 'st.On the way': 'On the way', 'st.In Progress': 'In progress', 'st.Completed': 'Completed', 'st.Rejected': 'Rejected', 'st.Cancelled': 'Cancelled',
    'foot.tag': 'One app for everyday services.', 'foot.rights': 'Made in Karachi for FemHack 2026 × Saylani IT.',
  },
  ur: {
    'nav.services': 'خدمات', 'nav.providers': 'ماہرین', 'nav.help': 'مدد', 'nav.dashboard': 'ڈیش بورڈ', 'nav.login': 'لاگ اِن', 'nav.join': 'شروع کریں',
    'nav.wallet': 'والٹ', 'nav.profile': 'پروفائل', 'nav.logout': 'لاگ آؤٹ', 'nav.notifications': 'اطلاعات', 'nav.bookings': 'میری بکنگز', 'nav.jobs': 'کام',
    'hero.eyebrow': 'کراچی · ابھی لائیو', 'hero.title1': 'گھر کا ہر کام،', 'hero.title2': 'بس ایک ٹیپ میں۔',
    'hero.sub': 'کراچی کے تصدیق شدہ ماہرین سے اے سی مرمت، ڈاکٹر، بل ادائیگی اور ٹیوٹر بُک کریں۔ والٹ سے ادائیگی کریں اور اپنا کام لائیو دیکھیں۔',
    'hero.cta': 'ماہر تلاش کریں', 'hero.cta2': 'ماہر بنیں', 'hero.search': 'آج آپ کو کیا چاہیے؟', 'hero.area': 'آپ کا علاقہ',
    'sec.cats': 'گھر کی ہر ضرورت', 'sec.how': 'یہ کیسے کام کرتا ہے', 'sec.live': 'پہنچتا ہوا دیکھیں', 'sec.top': 'اعلیٰ ریٹنگ، تصدیق شدہ', 'sec.voices': 'کراچی بولتا ہے', 'sec.faq': 'فوری جوابات',
    'common.book': 'ابھی بُک کریں', 'common.view': 'دیکھیں', 'common.save': 'محفوظ کریں', 'common.cancel': 'منسوخ', 'common.back': 'واپس', 'common.next': 'آگے', 'common.loading': 'لوڈ ہو رہا ہے…',
    'common.empty': 'ابھی کچھ نہیں', 'common.search': 'تلاش', 'common.verified': 'تصدیق شدہ', 'common.from': 'شروع', 'common.all': 'سب',
    'auth.login': 'خوش آمدید', 'auth.loginSub': 'بکنگ، ٹریکنگ اور ادائیگی کے لیے لاگ اِن کریں۔', 'auth.email': 'ای میل', 'auth.password': 'پاس ورڈ', 'auth.submit': 'لاگ اِن',
    'auth.register': 'اکاؤنٹ بنائیں', 'auth.registerSub': 'ایک منٹ سے کم وقت۔ کسٹمرز کو 5,000 روپے ویلکم والٹ کریڈٹ۔', 'auth.name': 'پورا نام', 'auth.phone': 'فون',
    'auth.noAccount': 'سہولت پر نئے ہیں؟', 'auth.haveAccount': 'پہلے سے اکاؤنٹ ہے؟', 'auth.demo': 'ڈیمو اکاؤنٹ آزمائیں', 'auth.iam': 'میں ہوں…', 'auth.customer': 'کسٹمر', 'auth.provider': 'ماہر', 'auth.admin': 'ایڈمن',
    'st.Requested': 'درخواست', 'st.Accepted': 'قبول', 'st.On the way': 'راستے میں', 'st.In Progress': 'کام جاری', 'st.Completed': 'مکمل', 'st.Rejected': 'مسترد', 'st.Cancelled': 'منسوخ',
    'foot.tag': 'روزمرہ خدمات کے لیے ایک ایپ۔', 'foot.rights': 'کراچی میں بنا — FemHack 2026 × سیلانی آئی ٹی۔',
  },
};


let current = (() => {
  try { return localStorage.getItem('sahulat_lang') || 'en'; } catch { return 'en'; }
})();

export const setRuntimeLang = (l) => { current = l === 'ur' ? 'ur' : 'en'; };
export const getLang = () => current;
export const isUrdu = () => current === 'ur';

const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m)) : s);

export const translate = (lang, key, vars) => {
  if (key == null || key === false) return key;
  if (typeof key !== 'string') return key;
  let out = (lang === 'ur' ? dict.ur[key] ?? UR[key] ?? UR[key.trim()] : undefined) ?? dict.en[key];
  if (out === undefined && lang === 'ur') {
    // server-generated sentences (notifications, wallet notes, bios)
    for (const [re, fn] of PATTERNS) {
      const m = re.exec(key);
      if (m) { out = fn(m, t); break; }
    }
  }
  return fill(out ?? key, vars);
};

export const t = (key, vars) => translate(current, key, vars);

/** Hook version: also subscribes the component to language changes. */
export function useT() {
  useSelector((s) => s.ui.lang);
  return t;
}
