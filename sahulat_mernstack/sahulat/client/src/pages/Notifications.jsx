import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, CreditCard, CalendarClock, BadgeCheck, Info } from 'lucide-react';
import { fetchNotifications, markAllRead, markRead } from '../store/notifSlice.js';
import { useEnter } from '../hooks/useGsap.js';
import { Button, Card, Empty, PageHeader, Tabs, cx } from '../components/ui/index.jsx';
import { timeAgo } from '../lib/format.js';
import { t } from '../lib/i18n.js';

const ICON = { booking: CalendarClock, payment: CreditCard, provider: BadgeCheck, info: Info };

export default function Notifications() {
  const dispatch = useDispatch();
  const nav = useNavigate();
  const { items, unread, loaded } = useSelector((s) => s.notif);
  const [tab, setTab] = useState('all');
  const root = useRef(null);
  useEffect(() => { dispatch(fetchNotifications()); }, [dispatch]);
  useEnter(root, [loaded, tab]);
  const list = tab === 'unread' ? items.filter((n) => !n.read) : items;

  return (
    <div ref={root}>
      <PageHeader title={t('Notifications')} sub={t('{n} unread', { n: unread })} actions={<Button variant="outline" size="sm" disabled={!unread} onClick={() => dispatch(markAllRead())}><CheckCheck className="h-4 w-4" /> {t('Mark all read')}</Button>} />
      <div data-enter className="space-y-4">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: 'all', label: t('All'), count: items.length }, { value: 'unread', label: t('Unread'), count: unread }]} />
        {list.length ? (
          <Card className="divide-y-2 divide-dashed divide-edge/20 overflow-hidden">
            {list.map((n) => {
              const I = ICON[n.type] || Bell;
              return (
                <button key={n._id} onClick={() => { if (!n.read) dispatch(markRead(n._id)); if (n.link) nav(n.link); }} className={cx('flex w-full items-start gap-4 px-5 py-4 text-start transition hover:bg-soft', !n.read && 'bg-marigold/15')}>
                  <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-xl border-2 border-edge text-[#17130F]', n.read ? 'bg-soft' : 'bg-marigold')}><I className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1"><span className="flex items-center gap-2 font-bold">{n.title}{!n.read && <span className="h-2.5 w-2.5 rounded-full border-2 border-edge bg-chili" />}</span>{n.body && <span className="block text-sm text-muted">{n.body}</span>}</span>
                  <span className="shrink-0 text-[11px] font-bold uppercase text-muted">{timeAgo(n.createdAt)}</span>
                </button>
              );
            })}
          </Card>
        ) : <Empty icon={Bell} title={tab === 'unread' ? t('No unread notifications') : t('No notifications yet')} hint={t('Updates about your bookings and payments show up here instantly.')} />}
      </div>
    </div>
  );
}
