import { useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowRight, BadgeCheck, Briefcase, CalendarDays, Clock, Hourglass, ShieldX, Star, Wallet } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import { useEnter, useLiveBooking } from '../../hooks/useGsap.js';
import { Button, Card, CountUp, Empty, PageHeader, Skeleton, Stat, StatusPill } from '../../components/ui/index.jsx';
import { fmtDateTime, pkr } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

function VerifyBanner({ p }) {
  const map = {
    verified: { icon: BadgeCheck, cls: 'bg-peacock/20', title: t('You are verified'), text: t('Customers see your Verified badge and can book you.') },
    pending: { icon: Hourglass, cls: 'bg-marigold/30', title: t('Application under review'), text: t('An admin is checking your documents. You will be notified here the moment it changes.') },
    rejected: { icon: ShieldX, cls: 'bg-chili/15', title: t('Application needs changes'), text: p?.rejectionReason || 'Please review and resubmit.' },
    incomplete: { icon: Hourglass, cls: 'bg-rose/25', title: t('Finish your application'), text: t('Upload your documents to get verified and start receiving jobs.') },
  };
  const m = map[p?.status || 'incomplete'];
  return (
    <Card className={`flex flex-wrap items-center gap-4 p-4 ${m.cls}`}>
      <span className="grid h-12 w-12 place-items-center rounded-xl border-2 border-edge bg-surface"><m.icon className="h-6 w-6" /></span>
      <div className="min-w-0 flex-1"><div className="font-display text-xl font-extrabold">{m.title}</div><div className="text-sm text-muted">{m.text}</div></div>
      {p?.status !== 'verified' && <Button to="/app/verification" variant="ink">{p?.status === 'pending' ? t('View application') : t('Open verification')}</Button>}
    </Card>
  );
}

export default function ProviderOverview() {
  const user = useSelector((s) => s.auth.user);
  const provider = useSelector((s) => s.auth.provider);
  const root = useRef(null);
  const { data, loading, reload } = useFetch('/bookings', { limit: 50 });
  useEnter(root, [loading]);
  useLiveBooking(useCallback(() => reload(true), [reload]));
  const items = data?.items || [];
  const requests = items.filter((b) => b.status === 'Requested');
  const active = items.filter((b) => ['Accepted', 'On the way', 'In Progress'].includes(b.status));
  const done = items.filter((b) => b.status === 'Completed').length;

  return (
    <div ref={root}>
      <PageHeader eyebrow={t('Provider')} title={t('Welcome, {name}', { name: user.name.split(' ')[0] })} sub={provider?.service ? t(provider.service.name) : t('Set up your service')} actions={provider?.status === 'verified' && <Button to="/app/availability" variant="outline"><CalendarDays className="h-4 w-4" /> {t('Availability')}</Button>} />
      <div data-enter className="space-y-6">
        <VerifyBanner p={provider} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label={t('New requests')} icon={Briefcase} color="bg-rose" value={requests.length} sub={t('waiting for you')} />
          <Stat label={t('Active jobs')} icon={Clock} color="bg-sky" value={active.length} sub={t('accepted / in progress')} />
          <Stat label={t('Completed')} icon={BadgeCheck} color="bg-peacock" value={done} sub={t('in your recent jobs')} />
          <Stat label={t('Earnings wallet')} icon={Wallet} color="bg-marigold" value={<CountUp to={user.walletBalance || 0} prefix="Rs " />} sub={<Link className="font-bold underline" to="/app/wallet">{t('View payouts')}</Link>} />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-extrabold">{t('New requests')}</h2>{provider && <span className="flex items-center gap-1 text-sm font-bold"><Star className="h-4 w-4 fill-marigold" />{Number(provider.ratingAvg || 0).toFixed(1)} ({provider.ratingCount})</span>}</div>
            {loading ? <Skeleton className="h-32" /> : requests.length ? (
              <ul className="space-y-3">{requests.slice(0, 5).map((b) => (
                <li key={b._id}><Link to={`/app/jobs/${b._id}`} className="card-flat flex items-center justify-between gap-3 bg-rose/15 p-3 transition hover:-translate-y-0.5 hover:shadow-hard-sm"><div className="min-w-0"><div className="truncate font-bold">{t(b.serviceName)} · {t(b.area)}</div><div className="text-xs text-muted">{fmtDateTime(b.scheduledFor)} · {b.customer?.name}</div></div><span className="font-mono font-extrabold">{pkr(b.price)}</span></Link></li>
              ))}</ul>
            ) : <Empty title={t('No new requests')} hint={t('New job alerts appear here live.')} />}
          </Card>
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-extrabold">{t('In progress')}</h2><Link to="/app/jobs" className="flex items-center gap-1 text-sm font-bold underline">{t('All jobs')} <ArrowRight className="h-3 w-3 rtl:rotate-180" /></Link></div>
            {active.length ? <ul className="divide-y-2 divide-dashed divide-edge/20">{active.slice(0, 5).map((b) => (
              <li key={b._id}><Link to={`/app/jobs/${b._id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-soft sm:px-2"><div className="min-w-0"><div className="truncate font-bold">{t(b.serviceName)}</div><div className="tag-mono text-muted">{b.trackingNo}</div></div><StatusPill status={b.status} /></Link></li>
            ))}</ul> : <Empty title={t('Nothing in progress')} />}
          </Card>
        </div>
      </div>
    </div>
  );
}
