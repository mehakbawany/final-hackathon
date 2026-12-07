import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowLeft, Clock, MapPin, ShieldCheck } from 'lucide-react';
import useFetch from '../hooks/useFetch.js';
import { Avatar, Button, Card, Empty, ErrorBox, Pagination, ServiceIcon, Skeleton, Stars, VerifiedBadge, Jaali } from '../components/ui/index.jsx';
import { dayLabel, fmtDate, pkr, slotLabel } from '../lib/format.js';
import { useEnter } from '../hooks/useGsap.js';
import { useRef } from 'react';
import { t } from '../lib/i18n.js';

export default function ProviderDetail() {
  const { id } = useParams();
  const user = useSelector((s) => s.auth.user);
  const root = useRef(null);
  const [rp, setRp] = useState(1);
  const { data, loading, error, reload } = useFetch(`/providers/${id}`);
  const { data: av } = useFetch('/availability', { provider: id });
  const { data: rev } = useFetch('/reviews', { provider: id, page: rp, limit: 5 });
  useEnter(root, [data?.provider?._id]);

  const days = useMemo(() => {
    const m = {};
    (av?.items || []).forEach((s) => (m[s.date] ||= []).push(s));
    return Object.entries(m).slice(0, 6);
  }, [av]);

  if (loading) return <div className="container-x py-10"><Skeleton className="h-72" /></div>;
  if (error) return <div className="container-x py-10"><ErrorBox message={error} onRetry={reload} /></div>;
  const p = data.provider;
  const total = data.distribution.reduce((a, b) => a + b.count, 0) || 1;
  const canBook = p.status === 'verified' && (!user || user.role === 'customer');

  return (
    <div ref={root} className="container-x py-8">
      <Link to="/providers" className="mb-4 inline-flex items-center gap-1 text-sm font-bold hover:underline"><ArrowLeft className="h-4 w-4 rtl:rotate-180" /> {t('All providers')}</Link>
      <div data-enter className="space-y-6">
        <Card className="relative overflow-hidden p-6 sm:p-8">
          <Jaali className="text-ink/[0.05]" id="j-pd" />
          <div className="relative flex flex-wrap items-center gap-6">
            <Avatar name={p.user.name} src={p.user.avatarUrl} size={96} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><h1 className="text-3xl font-extrabold sm:text-5xl">{p.user.name}</h1>{p.verified && <VerifiedBadge />}</div>
              <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold text-muted">
                <span className="flex items-center gap-1.5"><ServiceIcon name={p.service?.icon} className="h-4 w-4" />{p.service?.name}</span>
                <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" />{p.yearsExperience} {t('years')}</span>
                <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" />{p.areas.join(' · ')}</span>
              </p>
              <div className="mt-3"><Stars value={p.ratingAvg} count={p.ratingCount} size={20} /></div>
            </div>
            <div className="card-flat bg-marigold p-4 text-center text-[#17130F]">
              <div className="text-[11px] font-extrabold uppercase">{t('Quote from')}</div>
              <div className="font-display text-3xl font-extrabold">{pkr(p.price)}</div>
              {canBook ? <Button to={`/book/${p._id}`} variant="ink" className="mt-2 w-full">{t('Book now')}</Button> : p.status !== 'verified' ? <span className="mt-2 block text-xs font-bold">{t('Not yet verified')}</span> : <span className="mt-2 block text-xs font-bold">{t('Customers can book')}</span>}
            </div>
          </div>
        </Card>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card className="p-6">
              <h2 className="text-2xl font-extrabold">{t('About')}</h2>
              <p className="mt-2 text-muted">{t(p.bio) || t('This provider has not added a bio yet.')}</p>
              <div className="mt-4 flex items-center gap-2 rounded-xl border-2 border-edge bg-peacock/15 p-3 text-sm font-semibold"><ShieldCheck className="h-5 w-5 shrink-0 text-peacock" />{p.verified ? `${t('Identity documents reviewed by a Sahulat admin')}${p.verifiedAt ? ` ${t('on')} ${fmtDate(p.verifiedAt)}` : ''}.` : t('Verification pending.')}</div>
            </Card>

            <Card className="p-6">
              <h2 className="text-2xl font-extrabold">{t('Reviews')}</h2>
              <div className="mt-4 grid gap-6 sm:grid-cols-[180px_1fr]">
                <div className="text-center">
                  <div className="font-display text-6xl font-extrabold">{Number(p.ratingAvg).toFixed(1)}</div>
                  <Stars value={p.ratingAvg} size={18} className="justify-center" />
                  <div className="mt-1 text-xs text-muted">{p.ratingCount} {t('ratings')}</div>
                </div>
                <div className="space-y-1.5">
                  {data.distribution.map((d) => (
                    <div key={d.rating} className="flex items-center gap-2 text-xs font-bold">
                      <span className="w-6">{d.rating}★</span>
                      <div className="h-3 flex-1 overflow-hidden rounded-full border-2 border-edge bg-soft"><div className="h-full bg-marigold" style={{ width: `${(d.count / total) * 100}%` }} /></div>
                      <span className="w-8 text-end text-muted">{d.count}</span>
                    </div>
                  ))}
                </div>
              </div>
              <ul className="mt-6 divide-y-2 divide-dashed divide-edge/25">
                {rev?.items?.map((r) => (
                  <li key={r._id} className="py-4">
                    <div className="flex items-center justify-between"><span className="font-bold">{r.name}</span><span className="text-xs text-muted">{fmtDate(r.createdAt)}</span></div>
                    <Stars value={r.rating} size={14} />
                    {r.comment && <p className="mt-1 text-sm">{r.comment}</p>}
                  </li>
                ))}
                {rev && !rev.items.length && <li className="py-6 text-center text-sm text-muted">{t('No written reviews yet.')}</li>}
              </ul>
              <Pagination page={rev?.page || 1} pages={rev?.pages} onChange={setRp} />
            </Card>
          </div>

          <aside className="space-y-6">
            <Card className="p-5">
              <h2 className="text-xl font-extrabold">{t('Open slots')}</h2>
              <p className="mb-3 text-xs text-muted">{t('Karachi time · pick one when booking')}</p>
              {days.length ? (
                <ul className="space-y-3">
                  {days.map(([d, slots]) => (
                    <li key={d}>
                      <div className="mb-1 text-xs font-extrabold uppercase text-muted">{dayLabel(d)}</div>
                      <div className="flex flex-wrap gap-1.5">{slots.map((s) => <span key={s.slot} className={`chip !py-1 ${s.booked ? 'line-through opacity-40' : ''}`}>{slotLabel(s.slot)}</span>)}</div>
                    </li>
                  ))}
                </ul>
              ) : <Empty title={t('No open slots')} hint={t('This provider has not published availability yet.')} />}
              {canBook && <Button to={`/book/${p._id}`} className="mt-4 w-full">{t('Choose a slot')}</Button>}
            </Card>
          </aside>
        </div>
      </div>
    </div>
  );
}
