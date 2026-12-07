import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Printer } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import { Button, ErrorBox, Skeleton } from '../../components/ui/index.jsx';
import { Rickshaw } from '../../components/ui/Tracker.jsx';
import { fmtDateTime, pkr, slotLabel } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

export default function Receipt() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(`/bookings/${id}/receipt`);
  if (loading) return <Skeleton className="mx-auto h-[600px] max-w-md" />;
  if (error) return <div className="mx-auto max-w-md space-y-4"><ErrorBox message={error} onRetry={reload} /><Button to={`/app/bookings/${id}`} variant="outline">{t('Back to booking')}</Button></div>;
  const { booking: b, payment: p } = data;
  const url = `${window.location.origin}/track/${b.publicToken}`;
  const refunded = p.status === 'refunded';

  return (
    <div className="mx-auto max-w-md">
      <div className="no-print mb-4 flex items-center justify-between"><Link to={`/app/bookings/${id}`} className="inline-flex items-center gap-1 text-sm font-bold hover:underline"><ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('Booking')}</Link><Button size="sm" onClick={() => window.print()}><Printer className="h-4 w-4" /> {t('Print / Save PDF')}</Button></div>
      <article className="print-area perf relative border-2 border-edge bg-surface shadow-hard-lg" aria-label={t('Receipt')}>
        <header className="relative border-b-2 border-dashed border-edge bg-marigold px-6 py-5 text-center text-[#17130F]">
          <Rickshaw className="mx-auto mb-1 h-10 w-auto" />
          <div className="font-display text-3xl font-extrabold">{t('sahulat')}</div>
          <div className="text-[11px] font-extrabold uppercase tracking-[0.25em]">{t('Payment receipt')}</div>
        </header>
        {refunded && <div className="absolute end-4 top-28 rotate-12 rounded-lg border-4 border-chili px-3 py-1 font-display text-2xl font-extrabold text-chili">{t('REFUNDED')}</div>}
        {!refunded && <div className="absolute end-4 top-28 rotate-12 rounded-lg border-4 border-peacock px-3 py-1 font-display text-2xl font-extrabold text-peacock">{t('PAID')}</div>}
        <div className="space-y-4 px-6 py-6">
          <div className="text-center"><div className="text-[11px] font-bold uppercase text-muted">{t('Tracking number')}</div><div className="tag-mono text-2xl">{b.trackingNo}</div></div>
          <dl className="space-y-2 border-y-2 border-dashed border-edge/40 py-4 text-sm">
            {[['Receipt no.', p.receiptNo], ['Service', b.serviceName], ['Provider', b.provider.user.name], ['Customer', b.customer.name], ['Scheduled', `${fmtDateTime(b.scheduledFor)}${b.slot ? ` · ${slotLabel(b.slot)}` : ''}`], ['Area', b.area], ['Method', p.method], ['Paid at', fmtDateTime(p.paidAt)]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-end font-bold">{v}</dd></div>
            ))}
          </dl>
          <div className="flex items-end justify-between"><span className="font-bold">{t('Total paid')}</span><span className="font-display text-4xl font-extrabold">{pkr(p.amount)}</span></div>
          {refunded && <p className="text-xs font-bold text-chili">{t('Refunded')} {pkr(p.refundAmount)} {t('on')} {fmtDateTime(p.refundedAt)}</p>}
          <div className="flex items-center gap-4 border-t-2 border-dashed border-edge/40 pt-5">
            <div className="rounded-xl border-2 border-edge bg-white p-2"><QRCodeSVG value={url} size={104} /></div>
            <p className="text-xs text-muted"><b className="block text-sm text-ink">{t('Scan to track')}</b>{t('Opens a public tracking page with limited info — share it with family.')}</p>
          </div>
        </div>
        <footer className="border-t-2 border-dashed border-edge bg-soft px-6 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-muted">{t('Simulated payment · FemHack 2026 · Thank you!')}</footer>
      </article>
    </div>
  );
}
