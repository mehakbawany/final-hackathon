import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { BadgeCheck, FileText, Search, ShieldX } from 'lucide-react';
import api, { assetUrl, errMsg } from '../../lib/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useEnter } from '../../hooks/useGsap.js';
import { Avatar, Button, Card, Empty, ErrorBox, Input, Modal, PageHeader, Pagination, Skeleton, StatusPill, Tabs, Textarea, ServiceIcon } from '../../components/ui/index.jsx';
import { fmtDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

export default function AdminProviders() {
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [reject, setReject] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState('');
  const root = useRef(null);
  const { data, loading, error, reload } = useFetch('/admin/providers', { status, page, limit: 8, q: q || undefined });
  useEnter(root, [loading, status]);
  const counts = data?.counts || {};

  const act = async (id, action, why) => {
    setBusy(id + action);
    try { await api.patch(`/admin/providers/${id}/review`, { action, reason: why }); toast.success(action === 'verify' ? 'Provider verified ✓' : 'Application rejected', { className: 'toast-card' }); setReject(null); setReason(''); reload(true); }
    catch (e) { toast.error(errMsg(e), { className: 'toast-card' }); } finally { setBusy(''); }
  };

  return (
    <div ref={root}>
      <PageHeader eyebrow={t('Admin')} title={t('Provider verification')} sub={t('Review documents, then verify or reject.')} />
      <div data-enter className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} tabs={[{ value: 'pending', label: t('Pending'), count: counts.pending ?? 0 }, { value: 'verified', label: t('Verified'), count: counts.verified ?? 0 }, { value: 'rejected', label: t('Rejected'), count: counts.rejected ?? 0 }, { value: 'incomplete', label: t('Not applied'), count: counts.incomplete ?? 0 }]} />
          <div className="relative ms-auto w-full sm:w-64"><Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input className="!ps-9" placeholder={t('Search by name…')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label={t('Search providers')} /></div>
        </div>
        {error && <ErrorBox message={error} onRetry={reload} />}
        {loading && <div className="grid gap-4 lg:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48" />)}</div>}
        {!loading && data && !data.items.length && <Empty title={t('No {status} providers', { status: t(status) })} hint={t('Nothing to review here.')} />}
        <div className="grid gap-4 lg:grid-cols-2">
          {data?.items?.map((p) => (
            <Card key={p._id} className="p-5">
              <div className="flex items-start gap-3">
                <Avatar name={p.user.name} src={p.user.avatarUrl} size={52} />
                <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-lg font-extrabold">{p.user.name}</h3><StatusPill status={p.status} /></div><div className="truncate text-xs text-muted">{p.user.email} · {p.user.phone || t('no phone')}</div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">{p.service && <><ServiceIcon name={p.service.icon} className="h-4 w-4" />{p.service.name}</>} · {p.yearsExperience} {t('yrs')}</div></div>
              </div>
              {p.areas?.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{p.areas.map((a) => <span key={a} className="chip !py-0.5 !text-[10px]">{a}</span>)}</div>}
              {p.bio && <p className="mt-3 line-clamp-2 text-sm text-muted">{p.bio}</p>}
              <div className="mt-3 rounded-xl border-2 border-dashed border-edge/40 p-3">
                <div className="label">{t('Documents (')}{p.documents.length})</div>
                {p.documents.length ? <ul className="grid gap-2 sm:grid-cols-2">{p.documents.map((d) => (
                  <li key={d._id}><a href={assetUrl(d.url)} target="_blank" rel="noreferrer" className="card-flat flex items-center gap-2 p-2 text-xs font-bold transition hover:bg-marigold/25">
                    {/\.(png|jpe?g|webp|svg)$/i.test(d.url) ? <img src={assetUrl(d.url)} alt="" className="h-10 w-10 rounded border border-edge object-cover" /> : <FileText className="h-10 w-10 p-2" />}
                    <span className="min-w-0"><span className="block truncate uppercase">{d.kind}</span><span className="block truncate font-normal text-muted">{d.name}</span></span></a></li>
                ))}</ul> : <p className="text-xs text-muted">{t('No documents uploaded.')}</p>}
              </div>
              {p.status === 'rejected' && p.rejectionReason && <p className="mt-2 text-xs"><b>{t('Reason:')}</b> {p.rejectionReason}</p>}
              {p.status === 'verified' && <p className="mt-2 text-xs text-muted">{t('Verified')} {fmtDate(p.verifiedAt)}</p>}
              {['pending', 'rejected'].includes(p.status) && (
                <div className="mt-4 flex gap-2"><Button className="flex-1" loading={busy === p._id + 'verify'} onClick={() => act(p._id, 'verify')}><BadgeCheck className="h-4 w-4" /> {t('Verify')}</Button>{p.status === 'pending' && <Button variant="outline" className="flex-1" onClick={() => setReject(p)}><ShieldX className="h-4 w-4" /> {t('Reject')}</Button>}</div>
              )}
            </Card>
          ))}
        </div>
        <Pagination page={data?.page || 1} pages={data?.pages} onChange={setPage} />
      </div>

      <Modal open={Boolean(reject)} onClose={() => setReject(null)} title={t('Reject {name}?', { name: reject?.user.name })} footer={<><Button variant="outline" onClick={() => setReject(null)}>{t('Cancel')}</Button><Button variant="danger" disabled={reason.trim().length < 5} loading={busy === reject?._id + 'reject'} onClick={() => act(reject._id, 'reject', reason.trim())}>{t('Reject application')}</Button></>}>
        <p className="text-sm text-muted">{t('Tell the provider what to fix. They will see this reason and can re-apply.')}</p>
        <Textarea className="mt-3" placeholder={t('e.g. CNIC photo is blurry — please upload a clear copy')} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </div>
  );
}
