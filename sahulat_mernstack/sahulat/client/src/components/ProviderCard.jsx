import { Link } from 'react-router-dom';
import { Clock, MapPin } from 'lucide-react';
import { Avatar, Button, Stars, VerifiedBadge, ServiceIcon, cx } from './ui/index.jsx';
import { CAT_COLOR, pkr } from '../lib/format.js';
import { t, useT } from '../lib/i18n.js';

const bgFor = { marigold: 'bg-marigold', rose: 'bg-rose', sky: 'bg-sky', peacock: 'bg-peacock' };

export default function ProviderCard({ p }) {
  const t = useT();
  const color = bgFor[CAT_COLOR[p.category]] || 'bg-marigold';
  return (
    <div className="card card-hover group flex flex-col overflow-hidden">
      <div className={cx('relative flex items-center justify-between border-b-2 border-edge px-4 py-3 text-[#17130F]', color)}>
        <span className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide"><ServiceIcon name={p.service?.icon} className="h-4 w-4" />{p.service?.name}</span>
        {p.verified && <VerifiedBadge label={t('common.verified')} />}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-center gap-3">
          <Avatar name={p.user?.name} src={p.user?.avatarUrl} size={52} />
          <div className="min-w-0">
            <Link to={`/providers/${p._id}`} className="block truncate font-display text-lg font-extrabold hover:underline">{p.user?.name}</Link>
            <Stars value={p.ratingAvg} count={p.ratingCount} size={14} />
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-muted">
          <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{p.yearsExperience} {t('yrs experience')}</span>
          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{p.areas?.slice(0, 2).join(', ')}{p.areas?.length > 2 ? ` +${p.areas.length - 2}` : ''}</span>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div>
            <div className="text-[10px] font-bold uppercase text-muted">{t('common.from')}</div>
            <div className="font-display text-xl font-extrabold">{pkr(p.price)}</div>
          </div>
          <div className="flex gap-2">
            <Button to={`/providers/${p._id}`} variant="outline" size="sm">{t('common.view')}</Button>
            <Button to={`/book/${p._id}`} size="sm">{t('common.book')}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
