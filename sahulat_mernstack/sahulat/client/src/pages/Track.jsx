import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BadgeCheck, MapPin, QrCode, RefreshCw, Search, Star } from 'lucide-react';
import api, { errMsg } from '../lib/api.js';
import Tracker from '../components/ui/Tracker.jsx';
import { Button, Card, Input, Jaali, Skeleton, StatusPill, ServiceIcon } from '../components/ui/index.jsx';
import { fmtDateTime } from '../lib/format.js';
import { t } from '../lib/i18n.js';

/** /track → paste a link. /track/:token → PUBLIC tracking page (limited info, no login) */
export default function Track() {
  const { token } = useParams();
  const nav = useNavigate();
  const [val, setVal] = useState('');
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(Boolean(token));
  const [updated, setUpdated] = useState(null);

  const load = async (silent) => {
    if (!token) return;
    try {
      if (!silent) setLoading(true);
      const { data: d } = await api.get(`/public/track/${token}`);
      setData(d); setErr(''); setUpdated(new Date());
    } catch (e) { setErr(errMsg(e, t('Tracking link not found'))); setData(null); } finally { setLoading(false); }
  };
  useEffect(() => {
    load();
    if (!token) return;
    const id = setInterval(() => load(true), 12000); // public page polls (no login → no socket)
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const submit = (e) => {
    e.preventDefault();
    const t = val.trim().split('/').filter(Boolean).pop();
    if (t) nav(`/track/${t}`);
  };

  if (!token)
    return (
      <div className="container-x grid min-h-[60vh] place-items-center py-14">
        <Card className="relative w-full max-w-lg overflow-hidden p-8 text-center">
          <Jaali className="text-ink/[0.05]" id="j-tr" />
          <div className="relative">
            <span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl border-2 border-edge bg-marigold text-[#17130F] shadow-hard-sm"><QrCode className="h-8 w-8" /></span>
            <h1 className="text-3xl font-extrabold">{t('Track a booking')}</h1>
            <p className="mt-2 text-sm text-muted">{t('Scan the QR code on your receipt, or paste the tracking link here.')}</p>
            <form onSubmit={submit} className="mt-5 flex gap-2"><Input value={val} onChange={(e) => setVal(e.target.value)} placeholder="https://…/track/abc123" aria-label={t('Tracking link')} /><Button type="submit"><Search className="h-4 w-4" /></Button></form>
          </div>
        </Card>
      </div>
    );

  return (
    <div className="container-x py-10">
      <div className="mx-auto max-w-3xl">
        {loading && <Skeleton className="h-80" />}
        {err && <Card className="p-8 text-center"><h1 className="text-2xl font-extrabold">{t('Link not found')}</h1><p className="mt-1 text-muted">{t(err)}</p><Button to="/track" className="mt-4">{t('Try another link')}</Button></Card>}
        {data && (
          <Card className="relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-edge bg-marigold px-6 py-4 text-[#17130F]">
              <div><div className="text-[11px] font-extrabold uppercase tracking-widest">{t('Public tracking')}</div><div className="tag-mono text-2xl">{data.trackingNo}</div></div>
              <StatusPill status={data.status} className="bg-surface" />
            </div>
            <div className="p-6">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm font-semibold"><span className="flex items-center gap-1.5"><ServiceIcon name="sparkles" className="h-4 w-4" />{t(data.service)}</span><span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" />{t(data.area)}</span><span className="text-muted">{fmtDateTime(data.scheduledFor)}</span></div>
              <Tracker status={data.status} />
              <div className="mt-2 flex items-center justify-between rounded-xl border-2 border-edge bg-soft p-3 text-sm">
                <span className="font-bold">{data.provider.firstName} {data.provider.verified && <BadgeCheck className="inline h-4 w-4 text-peacock" />}</span>
                <span className="flex items-center gap-1 font-bold"><Star className="h-4 w-4 fill-marigold" />{Number(data.provider.rating).toFixed(1)}</span>
              </div>
              <h2 className="mb-2 mt-6 text-lg font-extrabold">{t('History')}</h2>
              <ol className="relative space-y-3 border-s-2 border-dashed border-edge/40 ps-5">
                {data.history.map((h, i) => <li key={i} className="relative"><span className="absolute -start-[1.72rem] top-1 h-3 w-3 rounded-full border-2 border-edge bg-marigold" /><b>{t(h.status)}</b><span className="ms-2 text-xs text-muted">{fmtDateTime(h.at)}</span></li>)}
              </ol>
              <div className="mt-6 flex items-center justify-between text-xs text-muted"><span>{t('Limited public view — no address, price or contact details.')}</span><button onClick={() => load(true)} className="flex items-center gap-1 font-bold hover:text-ink"><RefreshCw className="h-3 w-3" />{updated ? t('Updated just now') : t('Refresh')}</button></div>
            </div>
          </Card>
        )}
        <p className="mt-4 text-center text-sm"><Link to="/" className="font-bold underline">{t('Back to Sahulat')}</Link></p>
      </div>
    </div>
  );
}
