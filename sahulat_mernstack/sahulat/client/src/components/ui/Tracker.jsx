import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Check, X } from 'lucide-react';
import { STATUS_FLOW } from '../../lib/format.js';
import { cx } from './index.jsx';
import { useT } from '../../lib/i18n.js';

/** A tiny auto-rickshaw (truck-art colours) that drives along the route as the booking progresses */
export function Rickshaw({ className, cancelled }) {
  return (
    <svg viewBox="0 0 84 52" className={className} aria-hidden="true">
      <g stroke="#17130F" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
        <path d="M6 30c0-9 5-17 13-19h22c6 0 9 4 10 9l2 10H6z" fill={cancelled ? '#9A9486' : '#FFB81C'} />
        <path d="M14 14h30c4 0 7 2 8 6H10c0-3 1-5 4-6z" fill={cancelled ? '#6B6257' : '#0E8C7F'} />
        <path d="M52 22h14c5 0 9 3 10 8v5H52z" fill={cancelled ? '#9A9486' : '#E63B2E'} />
        <rect x="18" y="20" width="14" height="9" rx="2" fill="#FFF6DD" />
        <rect x="36" y="20" width="10" height="9" rx="2" fill="#FFF6DD" />
        <circle cx="20" cy="41" r="7" fill="#17130F" />
        <circle cx="20" cy="41" r="2.5" fill="#FFF6DD" />
        <circle cx="64" cy="41" r="7" fill="#17130F" />
        <circle cx="64" cy="41" r="2.5" fill="#FFF6DD" />
      </g>
    </svg>
  );
}

/**
 * Booking tracker: 5 stops on a dashed road, the rickshaw glides to the current stop.
 * Rejected and Cancelled bookings halt at the first stop and tint the road red.
 */
export default function Tracker({ status, className, compact }) {
  const t = useT();
  const carRef = useRef(null);
  const terminal = ['Cancelled', 'Rejected'].includes(status);
  const idx = terminal ? 0 : Math.max(0, STATUS_FLOW.indexOf(status));
  const pct = (idx / (STATUS_FLOW.length - 1)) * 100;
  const first = useRef(true);

  useEffect(() => {
    const el = carRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    gsap.to(el, { left: `${pct}%`, duration: first.current || reduce ? 0 : 1.4, ease: 'power3.inOut' });
    if (!reduce && !first.current) gsap.fromTo(el.firstChild, { y: 0 }, { y: -6, duration: 0.18, yoyo: true, repeat: 5, ease: 'sine.inOut' });
    first.current = false;
  }, [pct]);

  return (
    <div className={cx('relative select-none', compact ? 'pb-14 pt-10' : 'pb-16 pt-14', className)} dir="ltr">
      {/* road */}
      <div className="absolute left-[4%] right-[4%] top-[calc(3.5rem+15px)] h-1" style={compact ? { top: 'calc(2.5rem + 15px)' } : undefined}>
        <div className="absolute inset-0 dashed-road opacity-30" />
        <div className={cx('absolute inset-y-0 left-0 rounded-full', terminal ? 'bg-chili' : 'bg-peacock')} style={{ width: `${pct}%`, transition: 'width 1.4s cubic-bezier(.65,0,.35,1)' }} />
      </div>
      <div className="relative mx-[4%]">
        <div className="relative h-8">
          {STATUS_FLOW.map((s, i) => {
            const done = i <= idx && !terminal;
            return (
              <div key={s} className="absolute top-0 -translate-x-1/2" style={{ left: `${(i / (STATUS_FLOW.length - 1)) * 100}%` }}>
                <div className={cx('grid h-8 w-8 place-items-center rounded-full border-2 border-edge text-[#17130F] transition-colors duration-500', done ? 'bg-marigold' : 'bg-surface')}>
                  {terminal && i === 0 ? <X className="h-4 w-4 text-chili" strokeWidth={3} /> : done ? <Check className="h-4 w-4" strokeWidth={3} /> : <span className="text-[10px] font-extrabold text-muted">{i + 1}</span>}
                </div>
                <div className={cx('absolute left-1/2 top-10 w-20 -translate-x-1/2 text-center text-[10px] font-bold leading-tight sm:w-24 sm:text-xs', i === idx && !terminal ? 'text-ink' : 'text-muted')}>{t(`st.${s}`)}</div>
              </div>
            );
          })}
          {/* the vehicle */}
          <div ref={carRef} className="pointer-events-none absolute z-10 -translate-x-1/2" style={{ left: 0, top: compact ? '-2.4rem' : '-2.9rem' }}>
            <Rickshaw cancelled={terminal} className={compact ? 'h-9 w-auto' : 'h-11 w-auto'} />
          </div>
        </div>
      </div>
    </div>
  );
}
