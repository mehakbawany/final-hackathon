import { useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { Search } from 'lucide-react';
import api, { errMsg } from '../../lib/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useEnter } from '../../hooks/useGsap.js';
import { Avatar, Card, Empty, ErrorBox, Input, PageHeader, Pagination, Skeleton, Tabs, cx } from '../../components/ui/index.jsx';
import { fmtDate } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

export default function AdminUsers() {
  const me = useSelector((s) => s.auth.user);
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const root = useRef(null);
  const { data, loading, error, reload, setData } = useFetch('/admin/users', { role: role || undefined, q: q || undefined, page, limit: 12 });
  useEnter(root, [loading]);

  const toggle = async (u) => {
    try { const { data: r } = await api.patch(`/admin/users/${u._id}/active`, { isActive: !u.isActive }); setData((d) => ({ ...d, items: d.items.map((x) => (x._id === u._id ? { ...x, isActive: r.user.isActive } : x)) })); toast.success(r.user.isActive ? 'Account activated' : 'Account deactivated', { className: 'toast-card' }); }
    catch (e) { toast.error(errMsg(e), { className: 'toast-card' }); }
  };

  return (
    <div ref={root}>
      <PageHeader eyebrow={t('Admin')} title={t('Users')} sub={data ? t('{n} accounts', { n: data.total.toLocaleString() }) : ' '} />
      <div data-enter className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={role} onChange={(v) => { setRole(v); setPage(1); }} tabs={[{ value: '', label: t('All') }, { value: 'customer', label: t('Customers') }, { value: 'provider', label: t('Providers') }, { value: 'admin', label: t('Admins') }]} />
          <div className="relative ms-auto w-full sm:w-72"><Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input className="!ps-9" placeholder={t('Search name or email…')} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label={t('Search users')} /></div>
        </div>
        {error && <ErrorBox message={error} onRetry={reload} />}
        {loading ? <Skeleton className="h-96" /> : data?.items?.length ? (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b-2 border-edge bg-soft text-[11px] font-extrabold uppercase tracking-wider text-muted"><tr><th className="px-4 py-3 text-start">{t('User')}</th><th className="px-4 py-3 text-start">{t('Role')}</th><th className="px-4 py-3 text-start">{t('Area')}</th><th className="px-4 py-3 text-start">{t('Joined')}</th><th className="px-4 py-3 text-end">{t('Active')}</th></tr></thead>
              <tbody className="divide-y divide-edge/15">
                {data.items.map((u) => (
                  <tr key={u._id} className="hover:bg-marigold/10">
                    <td className="px-4 py-3"><span className="flex items-center gap-3"><Avatar name={u.name} src={u.avatarUrl} size={34} /><span className="min-w-0"><span className="block truncate font-bold">{u.name}</span><span className="block truncate text-xs text-muted">{u.email}</span></span></span></td>
                    <td className="px-4 py-3"><span className="chip !py-0.5 !text-[10px] uppercase">{t(u.role)}</span></td>
                    <td className="px-4 py-3">{u.area || '—'}</td>
                    <td className="px-4 py-3">{fmtDate(u.createdAt)}</td>
                    <td className="px-4 py-3 text-end"><button role="switch" aria-checked={u.isActive} aria-label={t('Toggle {name}', { name: u.name })} disabled={u._id === me._id} onClick={() => toggle(u)} className={cx('relative h-7 w-12 rounded-full border-2 border-edge transition disabled:opacity-40', u.isActive ? 'bg-peacock' : 'bg-soft')}><span className={cx('absolute top-0.5 h-5 w-5 rounded-full border-2 border-edge bg-surface transition-all', u.isActive ? 'start-[22px]' : 'start-0.5')} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        ) : <Empty title={t('No users found')} />}
        <Pagination page={data?.page || 1} pages={data?.pages} onChange={setPage} />
      </div>
    </div>
  );
}
