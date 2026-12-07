import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search, X } from 'lucide-react';
import useFetch from '../hooks/useFetch.js';
import { Button, Empty, ErrorBox, Input, PageHeader, Pagination, Select, Skeleton } from '../components/ui/index.jsx';
import ProviderCard from '../components/ProviderCard.jsx';
import { AREAS, CATEGORIES } from '../lib/format.js';
import { gsap } from '../hooks/useGsap.js';
import { t } from '../lib/i18n.js';

export default function Providers() {
  const [sp, setSp] = useSearchParams();
  const { data: svc } = useFetch('/services');
  const params = Object.fromEntries(sp.entries());
  const [q, setQ] = useState(params.q || '');
  const { data, loading, error, reload } = useFetch('/providers', { limit: 12, ...params });
  const set = (k, v) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v); else n.delete(k);
    if (k !== 'page') n.delete('page');
    setSp(n);
  };
  useEffect(() => {
    const id = setTimeout(() => q !== (params.q || '') && set('q', q), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  useEffect(() => {
    if (data?.items?.length) gsap.fromTo('.pcard > *', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: 'power2.out', clearProps: 'all' });
  }, [data]);
  const active = ['service', 'area', 'minRating', 'category', 'q'].filter((k) => params[k]);

  return (
    <div className="container-x py-10">
      <PageHeader eyebrow={t('Verified only')} title={t('Find a provider')} sub={data ? t('{n} verified providers match', { n: data.total }) : t('Loading…')} />

      <div className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search by name…')} className="!ps-9" aria-label={t('Search by name')} />
        </div>
        <Select aria-label={t('Service')} value={params.service || ''} onChange={(e) => set('service', e.target.value)}>
          <option value="">{t('All services')}</option>
          {CATEGORIES.map((c) => <optgroup key={c} label={t(c)}>{svc?.items?.filter((s) => s.category === c).map((s) => <option key={s._id} value={s.slug}>{t(s.name)}</option>)}</optgroup>)}
        </Select>
        <Select aria-label={t('Area')} value={params.area || ''} onChange={(e) => set('area', e.target.value)}>
          <option value="">{t('All areas')}</option>
          {AREAS.map((a) => <option key={a} value={a}>{t(a)}</option>)}
        </Select>
        <Select aria-label={t('Minimum rating')} value={params.minRating || ''} onChange={(e) => set('minRating', e.target.value)}>
          <option value="">{t('Any rating')}</option><option value="4.5">{t('4.5★ & up')}</option><option value="4">{t('4★ & up')}</option><option value="3.5">{t('3.5★ & up')}</option>
        </Select>
        <Select aria-label={t('Sort')} value={params.sort || 'rating'} onChange={(e) => set('sort', e.target.value)}>
          <option value="rating">{t('Top rated')}</option><option value="price">{t('Lowest price')}</option><option value="experience">{t('Most experienced')}</option><option value="newest">{t('Newest')}</option>
        </Select>
      </div>

      {active.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-muted" />
          {active.map((k) => <button key={k} className="chip chip-on" onClick={() => { if (k === 'q') setQ(''); set(k, ''); }}>{t(k)}: {t(params[k])} <X className="h-3 w-3" /></button>)}
          <Button size="sm" variant="ghost" onClick={() => { setQ(''); setSp({}); }}>{t('Clear all')}</Button>
        </div>
      )}

      {error && <ErrorBox message={error} onRetry={reload} />}
      <div className="pcard grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {loading && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56" />)}
        {!loading && data?.items?.map((p) => <ProviderCard key={p._id} p={p} />)}
      </div>
      {!loading && data && !data.items.length && <Empty title={t('No providers match')} hint={t('Try another area or remove a filter.')} action={<Button variant="outline" onClick={() => { setQ(''); setSp({}); }}>{t('Clear filters')}</Button>} />}
      <Pagination page={data?.page || 1} pages={data?.pages} onChange={(p) => { set('page', String(p)); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
    </div>
  );
}
