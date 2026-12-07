import { forwardRef, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, BadgeCheck, BookOpen, Bug, Calculator, ChevronLeft, ChevronRight, Code, Droplets, Flame, Hammer, Inbox, Lightbulb, Loader2, Smartphone, Smile, Snowflake,
  Sparkles, Star, Stethoscope, TestTube, Wifi, X, Zap,
} from 'lucide-react';
import gsap from 'gsap';
import { initials } from '../../lib/format.js';
import { t, useT } from '../../lib/i18n.js';
import { assetUrl } from '../../lib/api.js';

const cx = (...a) => a.filter(Boolean).join(' ');
export { cx };

/* ───────── Buttons ───────── */
export const Button = forwardRef(function Button({ variant = 'primary', size = 'md', to, href, loading, className, children, ...rest }, ref) {
  const cls = cx('btn', `btn-${variant}`, size === 'sm' && 'btn-sm', size === 'lg' && 'btn-lg', className);
  const content = (
    <>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </>
  );
  if (to) return <Link ref={ref} to={to} className={cls} {...rest}>{content}</Link>;
  if (href) return <a ref={ref} href={href} className={cls} {...rest}>{content}</a>;
  return (
    <button ref={ref} className={cls} disabled={loading || rest.disabled} {...rest}>
      {content}
    </button>
  );
});

/** Magnetic hover wrapper for hero CTAs (GSAP) */
export function Magnetic({ children, strength = 0.25 }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(pointer: coarse)').matches) return;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
    const move = (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * strength);
      yTo((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const leave = () => { xTo(0); yTo(0); };
    el.addEventListener('mousemove', move);
    el.addEventListener('mouseleave', leave);
    return () => { el.removeEventListener('mousemove', move); el.removeEventListener('mouseleave', leave); };
  }, [strength]);
  return <span ref={ref} className="inline-block">{children}</span>;
}

/* ───────── Surfaces ───────── */
export const Card = ({ className, hover, children, ...rest }) => (
  <div className={cx('card', hover && 'card-hover', className)} {...rest}>{children}</div>
);

export const Spinner = ({ className }) => <Loader2 className={cx('h-5 w-5 animate-spin', className)} />;

export const Skeleton = ({ className }) => <div className={cx('skeleton', className)} />;

export const Empty = ({ title = 'Nothing here yet', hint, action, icon: Icon = Inbox }) => (
  <div className="card-flat flex flex-col items-center gap-3 border-dashed px-6 py-12 text-center">
    <div className="grid h-14 w-14 place-items-center rounded-2xl border-2 border-edge bg-marigold text-[#17130F] shadow-hard-sm"><Icon className="h-7 w-7" /></div>
    <h3 className="text-lg font-bold">{t(title)}</h3>
    {hint && <p className="max-w-sm text-sm text-muted">{t(hint)}</p>}
    {action}
  </div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="card-flat flex flex-wrap items-center justify-between gap-3 border-chili bg-chili/10 p-4 text-sm">
    <span className="font-semibold">{t(message)}</span>
    {onRetry && <Button size="sm" variant="outline" onClick={() => onRetry()}>{t('Try again')}</Button>}
  </div>
);

export const SectionTitle = ({ eyebrow, title, sub, align = 'left', className }) => (
  <div className={cx('mb-8 max-w-2xl', align === 'center' && 'mx-auto text-center', className)} data-reveal>
    {eyebrow && <span className="sticker -rotate-2">{t(eyebrow)}</span>}
    <h2 className="mt-3 text-3xl font-extrabold leading-[1.05] sm:text-5xl">{t(title)}</h2>
    {sub && <p className="mt-3 text-base text-muted sm:text-lg">{t(sub)}</p>}
  </div>
);

export const PageHeader = ({ title, sub, actions, eyebrow }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      {eyebrow && <span className="sticker -rotate-1">{t(eyebrow)}</span>}
      <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{t(title)}</h1>
      {sub && <p className="mt-1 text-muted">{t(sub)}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

/* ───────── Form fields ───────── */
export const Field = ({ label, error, hint, children, className }) => (
  <label className={cx('block', className)}>
    {label && <span className="label">{t(label)}</span>}
    {children}
    {hint && !error && <span className="mt-1 block text-xs text-muted">{t(hint)}</span>}
    {error && <span role="alert" className="mt-1 block text-xs font-bold text-chili">{t(error)}</span>}
  </label>
);
export const Input = forwardRef(function Input({ className, invalid, ...p }, ref) {
  return <input ref={ref} className={cx('input', invalid && 'input-error', className)} {...p} />;
});
export const Select = forwardRef(function Select({ className, invalid, children, ...p }, ref) {
  return <select ref={ref} className={cx('input appearance-none bg-no-repeat pe-9', invalid && 'input-error', className)} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%23999' stroke-width='3'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")", backgroundPosition: 'right 12px center' }} {...p}>{children}</select>;
});
export const Textarea = forwardRef(function Textarea({ className, invalid, ...p }, ref) {
  return <textarea ref={ref} rows={3} className={cx('input resize-y', invalid && 'input-error', className)} {...p} />;
});

/* ───────── Status / badges ───────── */
const STATUS_STYLE = {
  Requested: 'bg-sky/30', Accepted: 'bg-marigold/50', 'On the way': 'bg-rose/40', 'In Progress': 'bg-peacock/35', Completed: 'bg-[#2E9E5B]/35', Rejected: 'bg-chili/30', Cancelled: 'bg-chili/30',
  pending: 'bg-marigold/50', verified: 'bg-peacock/35', rejected: 'bg-chili/30', incomplete: 'bg-soft', paid: 'bg-peacock/35', unpaid: 'bg-marigold/50', refunded: 'bg-sky/30',
};
export function StatusPill({ status, className }) {
  const t = useT();
  const label = t(`st.${status}`);
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full border-2 border-edge px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide', STATUS_STYLE[status] || 'bg-soft', className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-ink" />
      {label === `st.${status}` ? status : label}
    </span>
  );
}

export const VerifiedBadge = ({ className, label = 'Verified' }) => (
  <span className={cx('inline-flex items-center gap-1 rounded-full border-2 border-edge bg-peacock px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white', className)} title={t('ID-checked by Sahulat')}>
    <BadgeCheck className="h-3.5 w-3.5" /> {t(label)}
  </span>
);

export function Stars({ value = 0, size = 16, count, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1', className)} aria-label={t('{n} out of 5', { n: value })}>
      <span className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} style={{ width: size, height: size }} className={i <= Math.round(value) ? 'fill-marigold text-edge' : 'text-edge/30'} strokeWidth={2} />
        ))}
      </span>
      <span className="text-sm font-bold">{Number(value).toFixed(1)}</span>
      {count != null && <span className="text-xs text-muted">({count})</span>}
    </span>
  );
}

export function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1" role="radiogroup" aria-label={t('Rating')}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={t(i > 1 ? '{n} stars' : '{n} star', { n: i })} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(0)} onClick={() => onChange(i)} className="transition hover:scale-125">
          <Star className={cx('h-8 w-8', i <= (hover || value) ? 'fill-marigold text-edge' : 'text-edge/30')} />
        </button>
      ))}
    </div>
  );
}

const AVATAR_BG = ['bg-marigold', 'bg-rose', 'bg-sky', 'bg-peacock', 'bg-chili'];
export function Avatar({ name = '?', src, size = 40, className }) {
  const bg = AVATAR_BG[(name.charCodeAt(0) + name.length) % AVATAR_BG.length];
  return src ? (
    <img src={assetUrl(src)} alt={name} style={{ width: size, height: size }} className={cx('shrink-0 rounded-full border-2 border-edge object-cover', className)} />
  ) : (
    <span style={{ width: size, height: size, fontSize: size * 0.38 }} className={cx('grid shrink-0 place-items-center rounded-full border-2 border-edge font-display font-extrabold text-[#17130F]', bg, className)}>
      {initials(name)}
    </span>
  );
}

/* ───────── Modal ───────── */
export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    if (ref.current) gsap.fromTo(ref.current, { y: 30, opacity: 0, scale: 0.96 }, { y: 0, opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(1.6)' });
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-[2px]" onClick={onClose} />
      <div ref={ref} className={cx('card relative max-h-[90vh] w-full overflow-y-auto p-6', size === 'lg' ? 'max-w-2xl' : 'max-w-md')}>
        <button onClick={onClose} aria-label={t('Close')} className="absolute end-4 top-4 rounded-lg p-1 hover:bg-soft"><X className="h-5 w-5" /></button>
        {title && <h3 className="pe-8 text-xl font-extrabold">{t(title)}</h3>}
        <div className="mt-3">{children}</div>
        {footer && <div className="mt-5 flex flex-wrap justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
  return (
    <nav className="mt-6 flex flex-wrap items-center justify-center gap-1.5" aria-label={t('Pagination')}>
      <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label={t('Previous')}><ChevronLeft className="h-4 w-4 rtl:rotate-180" /></Button>
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-1.5">
          {i > 0 && n - nums[i - 1] > 1 && <span className="text-muted">…</span>}
          <Button size="sm" variant={n === page ? 'ink' : 'outline'} onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined}>{n}</Button>
        </span>
      ))}
      <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label={t('Next')}><ChevronRight className="h-4 w-4 rtl:rotate-180" /></Button>
    </nav>
  );
}

/* ───────── Decorative / brand ───────── */
export function Logo({ className, compact }) {
  return (
    <Link to="/" className={cx('group inline-flex items-center gap-2.5', className)} aria-label={t('Sahulat home')}>
      <span className="relative grid h-10 w-10 place-items-center rounded-xl border-2 border-edge bg-marigold shadow-hard-sm transition group-hover:-rotate-6">
        <svg viewBox="0 0 64 64" className="h-7 w-7" aria-hidden="true">
          <path d="M44 19c-3-5-9-6-14-4-7 2-10 8-6 12 4 3 11 3 16 7 4 3 1 9-5 11-5 1-10 0-14-4" fill="none" stroke="#17130F" strokeWidth="7" strokeLinecap="round" />
          <circle cx="50" cy="48" r="5.5" fill="#E63B2E" stroke="#17130F" strokeWidth="3" />
        </svg>
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="block font-display text-2xl font-extrabold tracking-tight">{t('sahulat')}</span>
          <span className="block font-urdu text-[11px] leading-snug text-muted">سہولت</span>
        </span>
      )}
    </Link>
  );
}

/** 8-pointed-star lattice (jaali) used as a quiet background texture */
export function Jaali({ className, id = 'jaali' }) {
  return (
    <svg className={cx('pointer-events-none absolute inset-0 h-full w-full', className)} aria-hidden="true">
      <defs>
        <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
          <path d="M28 4l6 14 14-6-6 14 14 6-14 6 6 14-14-6-6 14-6-14-14 6 6-14-14-6 14-6-6-14 14 6z" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

export function Marquee({ items, className, speed = 38 }) {
  const row = [...items, ...items];
  return (
    <div className={cx('overflow-hidden', className)} dir="ltr">
      <div className="flex w-max animate-marquee gap-8 whitespace-nowrap" style={{ animationDuration: `${speed}s` }}>
        {row.map((it, i) => (
          <span key={i} className="flex items-center gap-8 font-display text-xl font-extrabold uppercase tracking-tight sm:text-2xl">
            {it}
            <Star className="h-5 w-5 shrink-0 fill-current" />
          </span>
        ))}
      </div>
    </div>
  );
}

export function CountUp({ to = 0, duration = 1.6, prefix = '', suffix = '', decimals = 0 }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const o = { v: 0 };
    const tween = gsap.to(o, { v: Number(to) || 0, duration, ease: 'power2.out', onUpdate: () => { el.textContent = `${prefix}${o.v.toLocaleString('en-PK', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`; } });
    return () => tween.kill();
  }, [to, duration, prefix, suffix, decimals]);
  return <span ref={ref}>{prefix}0{suffix}</span>;
}

const ICONS = { snowflake: Snowflake, zap: Zap, droplets: Droplets, sparkles: Sparkles, hammer: Hammer, bug: Bug, stethoscope: Stethoscope, 'test-tube': TestTube, activity: Activity, smile: Smile, lightbulb: Lightbulb, smartphone: Smartphone, wifi: Wifi, flame: Flame, calculator: Calculator, 'book-open': BookOpen, code: Code };
export const ServiceIcon = ({ name, className = 'h-6 w-6' }) => {
  const I = ICONS[name] || Sparkles;
  return <I className={className} />;
};

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cx('flex flex-wrap gap-2', className)} role="tablist">
      {tabs.map((tab) => (
        <button key={tab.value} role="tab" aria-selected={value === tab.value} onClick={() => onChange(tab.value)} className={cx('chip', value === tab.value && 'chip-on')}>
          {t(tab.label)}
          {tab.count != null && <span className={cx('rounded-full px-1.5 text-[10px]', value === tab.value ? 'bg-bg/20' : 'bg-soft')}>{tab.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, sub, color = 'bg-surface', icon: Icon, className }) {
  return (
    <div className={cx('card relative overflow-hidden p-4', className)}>
      <div className={cx('absolute -end-4 -top-4 h-16 w-16 rounded-full border-2 border-edge opacity-90', color)} />
      {Icon && <Icon className="relative mb-2 h-5 w-5" />}
      <div className="relative text-[11px] font-extrabold uppercase tracking-wider text-muted">{t(label)}</div>
      <div className="relative mt-0.5 font-display text-2xl font-extrabold sm:text-3xl">{value}</div>
      {sub && <div className="relative mt-0.5 text-xs text-muted">{t(sub)}</div>}
    </div>
  );
}
