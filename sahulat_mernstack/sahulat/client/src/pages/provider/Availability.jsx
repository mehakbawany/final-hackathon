import { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { CalendarCheck, Copy, Lock, Save, Trash2 } from 'lucide-react';
import api, { errMsg } from '../../lib/api.js';
import useFetch from '../../hooks/useFetch.js';
import { useEnter } from '../../hooks/useGsap.js';
import { Button, Card, Empty, PageHeader, Skeleton, cx } from '../../components/ui/index.jsx';
import { SLOTS, addDaysISO, dayLabel, slotLabel, todayISO } from '../../lib/format.js';
import { t } from '../../lib/i18n.js';

const DAYS = 14;

export default function Availability() {
  const provider = useSelector((s) => s.auth.provider);
  const root = useRef(null);
  const from = useMemo(() => todayISO(), []);
  const to = addDaysISO(from, DAYS - 1);
  const { data, loading, reload } = useFetch('/availability/me', { from, to });
  const [draft, setDraft] = useState({}); // date -> Set(slot)
  const [orig, setOrig] = useState({});
  const [busy, setBusy] = useState(false);
  useEnter(root, [loading]);

  const dates = useMemo(() => Array.from({ length: DAYS }, (_, i) => addDaysISO(from, i)), [from]);
  const booked = useMemo(() => { const m = {}; (data?.items || []).filter((s) => s.booked).forEach((s) => (m[`${s.date}|${s.slot}`] = s.booking)); return m; }, [data]);

  useEffect(() => {
    if (!data) return;
    const m = {};
    dates.forEach((d) => (m[d] = new Set()));
    data.items.forEach((s) => m[s.date]?.add(s.slot));
    setDraft(m);
    setOrig(JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(m).map(([k, v]) => [k, [...v]])))));
  }, [data, dates]);

  const toggle = (d, s) => { if (booked[`${d}|${s}`]) return; setDraft((x) => { const n = new Set(x[d]); n.has(s) ? n.delete(s) : n.add(s); return { ...x, [d]: n }; }); };
  const setDay = (d, slots) => setDraft((x) => ({ ...x, [d]: new Set([...slots, ...SLOTS.filter((s) => booked[`${d}|${s}`])]) }));
  const copyToAll = (d) => dates.forEach((x) => x !== d && setDay(x, [...draft[d]].filter((s) => !booked[`${d}|${s}`])));
  const dirty = dates.filter((d) => draft[d] && JSON.stringify([...draft[d]].sort()) !== JSON.stringify([...(orig[d] || [])].sort()));

  const save = async () => {
    setBusy(true);
    try {
      let msg = 'Availability saved';
      for (const d of dirty) { const { data: r } = await api.put('/availability/me', { dates: [d], slots: [...draft[d]] }); if (r.locked) msg = r.message; }
      toast.success(msg, { className: 'toast-card', icon: '📅' });
      reload(true);
    } catch (e) { toast.error(errMsg(e), { className: 'toast-card' }); } finally { setBusy(false); }
  };

  if (provider && provider.status !== 'verified') return <Empty title={t('Availability unlocks after verification')} hint={t('Once an admin verifies your documents you can publish your open slots.')} action={<Button to="/app/verification">{t('Go to verification')}</Button>} />;

  return (
    <div ref={root}>
      <PageHeader eyebrow={t('Provider')} title={t('Availability calendar')} sub={t('Tap slots to open or close them. Booked slots are locked — nobody can double-book you.')}
        actions={<Button onClick={save} disabled={!dirty.length} loading={busy}><Save className="h-4 w-4" /> {t('Save')} {dirty.length ? `(${t(dirty.length > 1 ? '{n} days' : '{n} day', { n: dirty.length })})` : ''}</Button>} />
      <div data-enter className="space-y-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-bold"><span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 border-edge bg-marigold" /> {t('Open')}</span><span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 border-edge bg-surface" /> {t('Closed')}</span><span className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 border-edge bg-ink" /> {t('Booked (locked)')}</span></div>
        {loading ? <Skeleton className="h-96" /> : dates.map((d) => {
          const set = draft[d] || new Set();
          const isDirty = dirty.includes(d);
          return (
            <Card key={d} className={cx('flex flex-wrap items-center gap-3 p-3 sm:p-4', isDirty && 'ring-4 ring-marigold/50')}>
              <div className="w-28 shrink-0"><div className="font-display text-lg font-extrabold leading-tight">{dayLabel(d)}</div>{d === from && <span className="text-[10px] font-extrabold uppercase text-chili">{t('Today')}</span>}</div>
              <div className="flex flex-1 flex-wrap gap-2">
                {SLOTS.map((s) => {
                  const bk = booked[`${d}|${s}`];
                  const on = set.has(s);
                  return (
                    <button key={s} onClick={() => toggle(d, s)} disabled={Boolean(bk)} title={bk ? `${t('Booked')} · ${bk.trackingNo}` : on ? t('Open — click to close') : t('Closed — click to open')} aria-pressed={on}
                      className={cx('flex items-center gap-1.5 rounded-xl border-2 border-edge px-3 py-2 font-mono text-xs font-bold transition', bk ? 'cursor-not-allowed bg-ink text-bg' : on ? 'bg-marigold text-[#17130F] shadow-hard-sm' : 'bg-surface text-muted hover:-translate-y-0.5')}>
                      {bk && <Lock className="h-3 w-3" />}{slotLabel(s)}{bk && <span className="hidden text-[10px] opacity-70 sm:inline">{bk.trackingNo}</span>}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-1"><Button size="sm" variant="ghost" onClick={() => copyToAll(d)} title={t('Copy this day\'s slots to every day')}><Copy className="h-4 w-4" /></Button><Button size="sm" variant="ghost" onClick={() => setDay(d, [])} title={t('Close all free slots')}><Trash2 className="h-4 w-4" /></Button></div>
            </Card>
          );
        })}
        <p className="flex items-center gap-2 text-xs text-muted"><CalendarCheck className="h-4 w-4" /> {t('Times are Karachi time. A slot is claimed atomically when a customer books it.')}</p>
      </div>
    </div>
  );
}
