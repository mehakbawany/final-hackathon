import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { BadgeCheck, CalendarClock, CircleDollarSign, Download, FileText, Hourglass, Percent, ShieldAlert, Users } from 'lucide-react';
import useFetch from '../../hooks/useFetch.js';
import { useEnter } from '../../hooks/useGsap.js';
import { download, errMsg } from '../../lib/api.js';
import { Button, Card, CountUp, ErrorBox, Input, PageHeader, Skeleton, Stat, Avatar } from '../../components/ui/index.jsx';
import { CAT_HEX, STATUS_HEX, pkr } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

const PALETTE = ['#FFB81C', '#E63B2E', '#0E8C7F', '#FF6FA3', '#4AA8FF', '#8B5CF6', '#2E9E5B', '#F97316', '#14B8A6', '#EAB308', '#EC4899', '#64748B'];

function ChartCard({ title, sub, children, className }) {
  return <Card className={`p-5 ${className || ''}`}><h2 className="text-lg font-extrabold">{title}</h2>{sub && <p className="mb-2 text-xs text-muted">{sub}</p>}<div className="mt-2 h-64">{children}</div></Card>;
}

export default function AdminDashboard() {
  const root = useRef(null);
  const [range, setRange] = useState({ from: '', to: '' });
  const [exp, setExp] = useState('');
  const { data, loading, error, reload } = useFetch('/admin/stats', { from: range.from || undefined, to: range.to || undefined });
  useEnter(root, [loading]);

  const doExport = async (kind) => {
    setExp(kind);
    try { await download(kind === 'csv' ? '/admin/export/bookings.csv' : '/admin/export/report.pdf', { from: range.from || undefined, to: range.to || undefined }, `sahulat.${kind}`); toast.success(t('{kind} downloaded', { kind: kind.toUpperCase() }), { className: 'toast-card' }); }
    catch (e) { toast.error(errMsg(e), { className: 'toast-card' }); } finally { setExp(''); }
  };

  return (
    <div ref={root}>
      <PageHeader eyebrow={t('Admin')} title={t('Marketplace dashboard')} sub={t('Bookings, revenue and providers at a glance. Revenue is simulated.')}
        actions={<><label className="flex items-center gap-1 text-xs font-bold">{t('From')} <Input type="date" className="!w-auto !py-1.5" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} /></label><label className="flex items-center gap-1 text-xs font-bold">{t('To')} <Input type="date" className="!w-auto !py-1.5" value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} /></label>
          <Button size="sm" variant="outline" loading={exp === 'csv'} onClick={() => doExport('csv')}><Download className="h-4 w-4" /> {t('CSV')}</Button><Button size="sm" variant="outline" loading={exp === 'pdf'} onClick={() => doExport('pdf')}><FileText className="h-4 w-4" /> {t('PDF')}</Button></>} />
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div> : data && (
        <div data-enter className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label={t('Bookings')} icon={CalendarClock} color="bg-sky" value={<CountUp to={data.totals.bookings} />} sub={t('in range')} />
            <Stat label={t('Revenue (simulated)')} icon={CircleDollarSign} color="bg-marigold" value={<CountUp to={data.revenue.gross} prefix="Rs " />} sub={t('{n} payments', { n: data.revenue.payments.toLocaleString() })} />
            <Stat label={t('Commission 10%')} icon={Percent} color="bg-peacock" value={<CountUp to={data.revenue.commission} prefix="Rs " />} sub={t('platform earnings')} />
            <Stat label={t('Customers')} icon={Users} color="bg-rose" value={<CountUp to={data.totals.customers} />} sub={t('registered')} />
            <Stat label={t('Verified providers')} icon={BadgeCheck} color="bg-peacock" value={<CountUp to={data.totals.providers} />} sub={t('bookable now')} />
            <Link to="/admin/providers"><Stat label={t('Pending verification')} icon={Hourglass} color="bg-marigold" value={data.totals.pendingProviders} sub={t('review applications →')} className="h-full transition hover:-translate-y-1" /></Link>
            <Stat label={t('Flagged payments')} icon={ShieldAlert} color="bg-chili" value={data.totals.flaggedPayments} sub={t('excluded from revenue')} />
            <Stat label={t('Avg. booking value')} icon={CircleDollarSign} color="bg-sky" value={data.revenue.payments ? pkr(Math.round(data.revenue.gross / data.revenue.payments)) : '—'} sub={t('per paid booking')} />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <ChartCard title={t('Bookings by status')} sub={t('Click-free overview of the lifecycle')}>
              <ResponsiveContainer><PieChart><Pie data={data.byStatus} dataKey="count" nameKey="name" innerRadius={52} outerRadius={88} paddingAngle={2} stroke="rgb(var(--edge))" strokeWidth={2}>{data.byStatus.map((s) => <Cell key={s.name} fill={STATUS_HEX[s.name] || '#999'} />)}</Pie><Tooltip /><Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} /></PieChart></ResponsiveContainer>
            </ChartCard>
            <ChartCard title={t('Bookings by category')}>
              <ResponsiveContainer><BarChart data={data.byCategory}><CartesianGrid vertical={false} /><XAxis dataKey="name" tickFormatter={(v) => v.split(' ')[0]} /><YAxis width={40} /><Tooltip cursor={{ fill: 'rgba(128,128,128,.1)' }} /><Bar dataKey="count" radius={[8, 8, 0, 0]} stroke="rgb(var(--edge))" strokeWidth={2}>{data.byCategory.map((c) => <Cell key={c.name} fill={CAT_HEX[c.name] || '#999'} />)}</Bar></BarChart></ResponsiveContainer>
            </ChartCard>
            <ChartCard title={t('Bookings by area')}>
              <ResponsiveContainer><BarChart data={data.byArea} layout="vertical" margin={{ left: 12 }}><CartesianGrid horizontal={false} /><XAxis type="number" /><YAxis type="category" dataKey="name" width={104} tick={{ fontSize: 11 }} /><Tooltip cursor={{ fill: 'rgba(128,128,128,.1)' }} /><Bar dataKey="count" radius={[0, 8, 8, 0]} fill="#FFB81C" stroke="rgb(var(--edge))" strokeWidth={2} /></BarChart></ResponsiveContainer>
            </ChartCard>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
            <ChartCard title={t('Monthly bookings & revenue')} sub={t('Revenue = successful, non-flagged payments')}>
              <ResponsiveContainer><AreaChart data={data.monthly}><defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFB81C" stopOpacity={0.9} /><stop offset="100%" stopColor="#FFB81C" stopOpacity={0.05} /></linearGradient></defs><CartesianGrid vertical={false} /><XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis yAxisId="l" width={40} /><YAxis yAxisId="r" orientation="right" width={56} tickFormatter={(v) => `${Math.round(v / 1000)}k`} /><Tooltip formatter={(v, n) => (n === 'revenue' ? pkr(v) : v)} /><Legend wrapperStyle={{ fontSize: 12 }} /><Area yAxisId="l" type="monotone" dataKey="bookings" stroke="#0E8C7F" strokeWidth={3} fill="url(#gr)" /><Area yAxisId="r" type="monotone" dataKey="revenue" stroke="#E63B2E" strokeWidth={3} fill="none" /></AreaChart></ResponsiveContainer>
            </ChartCard>
            <ChartCard title={t('Revenue by payment method')}>
              <ResponsiveContainer><PieChart><Pie data={data.byMethod} dataKey="amount" nameKey="name" outerRadius={86} stroke="rgb(var(--edge))" strokeWidth={2}>{data.byMethod.map((m, i) => <Cell key={m.name} fill={PALETTE[i % PALETTE.length]} />)}</Pie><Tooltip formatter={(v) => pkr(v)} /><Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} /></PieChart></ResponsiveContainer>
            </ChartCard>
          </div>

          <Card className="p-5">
            <h2 className="mb-3 text-lg font-extrabold">{t('Top providers (completed jobs)')}</h2>
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-[11px] font-extrabold uppercase tracking-wider text-muted"><tr><th className="py-2 text-start">{t('Provider')}</th><th className="text-start">{t('Category')}</th><th className="text-end">{t('Rating')}</th><th className="text-end">{t('Completed')}</th><th className="text-end">{t('Booked value')}</th></tr></thead>
              <tbody className="divide-y divide-edge/15">{data.topProviders.map((p) => <tr key={p._id}><td className="py-2.5"><span className="flex items-center gap-2 font-bold"><Avatar name={p.name} size={28} />{p.name}</span></td><td>{t(p.category)}</td><td className="text-end font-bold">{p.rating?.toFixed(1)}★</td><td className="text-end font-mono font-bold">{p.completed}</td><td className="text-end font-mono">{pkr(p.earned)}</td></tr>)}</tbody></table></div>
          </Card>
        </div>
      )}
    </div>
  );
}
