import { useState } from 'react';
import { Plus } from 'lucide-react';
import { cx } from './ui/index.jsx';
import { t } from '../lib/i18n.js';

export default function FaqList({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="space-y-3">
      {items.map((f, i) => (
        <div key={f.q} className="card-flat overflow-hidden bg-surface">
          <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
            <span className="font-display text-lg font-bold">{t(f.q)}</span>
            <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-edge transition-transform', open === i ? 'rotate-45 bg-marigold text-[#17130F]' : 'bg-surface')}><Plus className="h-4 w-4" /></span>
          </button>
          <div className={cx('grid transition-all duration-300', open === i ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
            <div className="overflow-hidden"><p className="px-5 pb-5 text-sm leading-relaxed text-muted">{t(f.a)}</p></div>
          </div>
        </div>
      ))}
    </div>
  );
}
