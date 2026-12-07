import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, FileText, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import useFetch from '../hooks/useFetch.js';
import { useLiveBooking } from '../hooks/useGsap.js';
import { download, errMsg } from '../lib/api.js';
import { Avatar, Button, Card, Empty, ErrorBox, Input, PageHeader, Pagination, Select, Skeleton, StatusPill, Tabs } from '../components/ui/index.jsx';
import { ALL_STATUSES, AREAS, CATEGORIES, fmtDate, pkr, slotLabel } from '../lib/format.js';
import { gsap } from '../hooks/useGsap.js';
import { t } from '../lib/i18n.js';

/** One list for three roles: customer (own), provider (their jobs), admin (everything + filters + export) */
export default function Bookings({ mode }) {
  const [sp, setSp] = useSearchParams();
  const params = Object.fromEntries(sp.entries());
  const [q, setQ] = useState(params.q || '');
  const [exporting, setExporting] = useState('');
  const { data, loading, error, reload } = useFetch('/bookings', { limit: 12, ...params });
  useLiveBooking(useCallback(() => reload(true), [reload]));

  const set = (k, v) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v); else n.delete(k);
    if (k !== 'page') n.delete('page');
    setSp(n);
  };
  useEffect(() => { const id = setTimeout(() => q !== (params.q || '') && set('q', q), 350); return () => clearTimeout(id); /* eslint-disable-next-line */ }, [q]);
  useEffect(() => { if (data?.items?.length) gsap.fromTo('.brow', { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.03, clearProps: 'all' }); }, [data]);

  const base = mode === 'provider' ? '/app/jobs' : '/app/bookings';
  const exp = async (kind) => {
    setExporting(kind);
    try {
      const { page, limit, ...f } = params;
      await download(kind === 'csv' ? '/admin/export/bookings.csv' : '/admin/export/report.pdf', f, kind === 'csv' ? 'bookings.csv' : 'report.pdf');
      toast.success(t('{kind} downloaded', { kind: kind.toUpperCase() }), { className: 'toast-card' });
    } catch (e) { toast.error(errMsg(e), { className: 'toast-card' }); } finally { setExporting(''); }
  };
  const title = t(mode === 'admin' ? 'All bookings' : mode === 'provider' ? 'My jobs' : 'My bookings');
  const statuses = params.status ? params.status.split(',') : [];

  return (
    <div>
      <PageHeader eyebrow={mode === 'admin' ? t('Admin') : undefined} title={title} sub={data ? t('{n} results', { n: data.total.toLocaleString() }) : ' '}
        actions={mode === 'admin' ? <><Button variant="outline" size="sm" loading={exporting === 'csv'} onClick={() => exp('csv')}><Download className="h-4 w-4" /> {t('CSV')}</Button><Button variant="outline" size="sm" loading={exporting === 'pdf'} onClick={() => exp('pdf')}><FileText className="h-4 w-4" /> {t('PDF report')}</Button></> : mode === 'customer' ? <Button to="/providers">{t('New booking')}</Button> : null} />

      <Card className="mb-5 space-y-3 p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2"><Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input className="!ps-9" placeholder={t('Search tracking no., service or area…')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Search bookings')} /></div>
          <Select aria-label={t('Category')} value={params.category || ''} onChange={(e) => set('category', e.target.value)}><option value="">{t('All categories')}</option>{CATEGORIES.map((c) => <option key={c} value={c}>{t(c)}</option>)}</Select>
          <Select aria-label={t('Area')} value={params.area || ''} onChange={(e) => set('area', e.target.value)}><option value="">{t('All areas')}</option>{AREAS.map((a) => <option key={a} value={a}>{t(a)}</option>)}</Select>
          <Select aria-label={t('Payment')} value={params.paymentStatus || ''} onChange={(e) => set('paymentStatus', e.target.value)}><option value="">{t('Any payment')}</option><option value="unpaid">{t('Unpaid')}</option><option value="paid">{t('Paid')}</option><option value="refunded">{t('Refunded')}</option></Select>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={statuses[0] || ''} onChange={(v) => set('status', v)} tabs={[{ value: '', label: t('All') }, ...ALL_STATUSES.map((s) => ({ value: s, label: s }))]} />
          {mode === 'admin' && (
            <div className="ms-auto flex items-center gap-2 text-xs font-bold">
              <label>{t('From')} <Input type="date" className="!inline-block !w-auto !py-1.5" value={params.from || ''} onChange={(e) => set('from', e.target.value)} /></label>
              <label>{t('To')} <Input type="date" className="!inline-block !w-auto !py-1.5" value={params.to || ''} onChange={(e) => set('to', e.target.value)} /></label>
            </div>
          )}
        </div>
      </Card>

      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>}
      {!loading && data && !data.items.length && <Empty title={t('No bookings found')} hint={t('Try clearing a filter.')} />}

      {!loading && data?.items?.length > 0 && (
        <>
          {/* desktop table */}
          <div className="card hidden overflow-hidden md:block">
            <table className="w-full text-sm">
              <thead className="border-b-2 border-edge bg-soft text-start text-[11px] font-extrabold uppercase tracking-wider text-muted">
                <tr><th className="px-4 py-3 text-start">{t('Tracking')}</th><th className="px-4 py-3 text-start">{t('Service')}</th><th className="px-4 py-3 text-start">{mode === 'provider' ? t('Customer') : t('Provider')}</th><th className="px-4 py-3 text-start">{t('When')}</th><th className="px-4 py-3 text-start">{t('Area')}</th><th className="px-4 py-3 text-end">{t('Price')}</th><th className="px-4 py-3 text-start">{t('Status')}</th></tr>
              </thead>
              <tbody className="divide-y divide-edge/15">
                {data.items.map((b) => {
                  const person = mode === 'provider' ? b.customer?.name : b.provider?.user?.name;
                  return (
                    <tr key={b._id} className="brow transition hover:bg-marigold/15">
                      <td className="px-4 py-3"><Link to={`${mode === 'admin' ? '/app/bookings' : base}/${b._id}`} className="tag-mono underline-offset-2 hover:underline">{b.trackingNo}</Link></td>
                      <td className="px-4 py-3 font-bold">{t(b.serviceName)}<div className="text-[11px] font-medium text-muted">{t(b.category)}</div></td>
                      <td className="px-4 py-3"><span className="flex items-center gap-2"><Avatar name={person || '?'} size={26} />{person}</span></td>
                      <td className="px-4 py-3 whitespace-nowrap">{fmtDate(b.scheduledFor)}<div className="text-[11px] text-muted">{b.slot ? slotLabel(b.slot) : ''}</div></td>
                      <td className="px-4 py-3">{t(b.area)}</td>
                      <td className="px-4 py-3 text-end font-mono font-bold">{pkr(b.price)}<div className="text-[10px] font-bold uppercase text-muted">{t(b.paymentStatus)}</div></td>
                      <td className="px-4 py-3"><StatusPill status={b.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* mobile cards */}
          <ul className="space-y-3 md:hidden">
            {data.items.map((b) => (
              <li key={b._id} className="brow"><Link to={`${mode === 'admin' ? '/app/bookings' : base}/${b._id}`} className="card block p-4">
                <div className="flex items-start justify-between gap-2"><div><div className="font-display text-lg font-extrabold">{t(b.serviceName)}</div><div className="tag-mono text-muted">{b.trackingNo}</div></div><StatusPill status={b.status} /></div>
                <div className="mt-2 flex items-center justify-between text-sm"><span className="text-muted">{fmtDate(b.scheduledFor)} · {t(b.area)}</span><b className="font-mono">{pkr(b.price)}</b></div>
              </Link></li>
            ))}
          </ul>
        </>
      )}
      <Pagination page={data?.page || 1} pages={data?.pages} onChange={(p) => set('page', String(p))} />
    </div>
  );
}
