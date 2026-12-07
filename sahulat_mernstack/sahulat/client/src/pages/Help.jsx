import { useMemo, useRef, useState } from 'react';
import { Headset, Search, ShieldAlert, Clock } from 'lucide-react';
import { Card, Input, SectionTitle, Tabs } from '../components/ui/index.jsx';
import FaqList from '../components/FaqList.jsx';
import { FAQ } from '../lib/faq.js';
import { useReveal } from '../hooks/useGsap.js';
import { t } from '../lib/i18n.js';

export default function Help() {
  const [g, setG] = useState('');
  const [q, setQ] = useState('');
  const root = useRef(null);
  const groups = [...new Set(FAQ.map((f) => f.group))];
  const items = useMemo(() => FAQ.filter((f) => (!g || f.group === g) && (t(f.q) + t(f.a)).toLowerCase().includes(q.toLowerCase())), [g, q]);
  useReveal(root, [items.length]);
  return (
    <div ref={root} className="container-x py-12">
      <SectionTitle eyebrow={t('Help centre')} title={t('Policies, in plain words')} sub={t('Everything on this page comes from the official Sahulat policy sheet.')} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3" data-stagger>
        {[[Headset, 'AI assistant', '24 / 7'], [Clock, 'Human support', '9am – 9pm'], [ShieldAlert, 'Urgent safety issues', 'Escalated immediately']].map(([I, a, b]) => (
          <Card key={a} className="flex items-center gap-3 p-4"><span className="grid h-11 w-11 place-items-center rounded-xl border-2 border-edge bg-marigold text-[#17130F]"><I className="h-5 w-5" /></span><div><div className="text-xs font-bold uppercase text-muted">{a}</div><div className="font-display text-lg font-extrabold">{b}</div></div></Card>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:w-72"><Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><Input className="!ps-9" placeholder={t('Search help…')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Search help')} /></div>
        <Tabs value={g} onChange={setG} tabs={[{ value: '', label: t('All') }, ...groups.map((x) => ({ value: x, label: x }))]} />
      </div>
      <div className="max-w-3xl" key={g + q}><FaqList items={items} />{!items.length && <p className="py-10 text-center text-muted">{t('Nothing matches your search.')}</p>}</div>
    </div>
  );
}
