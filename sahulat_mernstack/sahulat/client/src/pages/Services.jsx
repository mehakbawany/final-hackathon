import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import useFetch from '../hooks/useFetch.js';
import { useReveal } from '../hooks/useGsap.js';
import { ErrorBox, Input, Jaali, SectionTitle, ServiceIcon, Skeleton, Tabs, cx } from '../components/ui/index.jsx';
import { CAT_COLOR, CATEGORIES, pkr } from '../lib/format.js';
import { t } from '../lib/i18n.js';

const bg = { marigold: 'bg-marigold', rose: 'bg-rose', sky: 'bg-sky', peacock: 'bg-peacock' };

export default function Services() {
  const [sp, setSp] = useSearchParams();
  const [q, setQ] = useState('');
  const { data, loading, error, reload } = useFetch('/services');
  const root = useRef(null);
  const cat = sp.get('category') || '';
  const items = useMemo(() => (data?.items || []).filter((s) => (!cat || s.category === cat) && s.name.toLowerCase().includes(q.toLowerCase())), [data, cat, q]);
  useReveal(root, [items.length, cat]);

  return (
    <div ref={root} className="container-x py-12">
      <div className="relative mb-10 overflow-hidden rounded-3xl border-2 border-edge bg-surface p-6 shadow-hard sm:p-10">
        <Jaali className="text-ink/[0.06]" id="j-svc" />
        <div className="relative"><SectionTitle eyebrow={t('Catalogue')} title={t('Every service, one place')} sub={t('Price ranges are what you see; your provider confirms the final quote before starting.')} className="!mb-6" /></div>
        <div className="relative flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Input placeholder={t('Search services…')} value={q} onChange={(e) => setQ(e.target.value)} className="!ps-9" aria-label={t('Search services')} />
          </div>
          <Tabs value={cat} onChange={(v) => setSp(v ? { category: v } : {})} tabs={[{ value: '', label: t('All') }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]} />
        </div>
      </div>

      {error && <ErrorBox message={error} onRetry={reload} />}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
        {loading && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-44" />)}
        {items.map((s) => (
          <Link key={s._id} to={`/providers?service=${s.slug}`} className="card card-hover group flex flex-col gap-4 p-5">
            <div className="flex items-start justify-between">
              <span className={cx('grid h-14 w-14 place-items-center rounded-2xl border-2 border-edge text-[#17130F] shadow-hard-sm transition group-hover:rotate-6', bg[CAT_COLOR[s.category]])}><ServiceIcon name={s.icon} className="h-7 w-7" /></span>
              <span className="chip !py-0.5 !text-[10px]">{t(s.category)}</span>
            </div>
            <div>
              <h3 className="text-2xl font-extrabold">{s.name}</h3>
              <p className="mt-1 text-sm text-muted"><span className="font-mono font-bold text-ink">{pkr(s.minPrice)}</span> – <span className="font-mono font-bold text-ink">{pkr(s.maxPrice)}</span></p>
            </div>
            <span className="mt-auto flex items-center gap-1 text-sm font-extrabold">{t('Find providers')} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1 rtl:rotate-180" /></span>
          </Link>
        ))}
      </div>
      {!loading && !items.length && !error && <p className="py-16 text-center text-muted">{t('No services match “')}{q}”.</p>}
    </div>
  );
}
