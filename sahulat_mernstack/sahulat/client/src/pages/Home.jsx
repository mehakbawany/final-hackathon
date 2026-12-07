import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowRight, BadgeCheck, BellRing, CalendarCheck, CreditCard, MapPin, Search, ShieldCheck, Smartphone, Star, Wallet, Zap } from 'lucide-react';
import { gsap, prefersReducedMotion, useReveal } from '../hooks/useGsap.js';
import useFetch from '../hooks/useFetch.js';
import { Button, CountUp, Jaali, Magnetic, Marquee, Avatar, SectionTitle, ServiceIcon, Select, Skeleton, cx } from '../components/ui/index.jsx';
import Tracker from '../components/ui/Tracker.jsx';
import ProviderCard from '../components/ProviderCard.jsx';
import FaqList from '../components/FaqList.jsx';
import { FAQ } from '../lib/faq.js';
import { AREAS, CAT_COLOR, CATEGORIES, STATUS_FLOW, pkr } from '../lib/format.js';
import { t, useT } from '../lib/i18n.js';

const catBg = { marigold: 'bg-marigold', rose: 'bg-rose', sky: 'bg-sky', peacock: 'bg-peacock' };

function HeroSearch({ services }) {
  const t = useT();
  const nav = useNavigate();
  const [svc, setSvc] = useState('');
  const [area, setArea] = useState('');
  const go = (e) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (svc) q.set('service', svc);
    if (area) q.set('area', area);
    nav(`/providers?${q}`);
  };
  return (
    <form onSubmit={go} className="card mt-8 grid gap-2 p-2.5 sm:grid-cols-[1.4fr_1fr_auto]" role="search">
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <Select aria-label={t('hero.search')} value={svc} onChange={(e) => setSvc(e.target.value)} className="!ps-9">
          <option value="">{t('hero.search')}</option>
          {CATEGORIES.map((c) => (
            <optgroup key={c} label={t(c)}>{services.filter((s) => s.category === c).map((s) => <option key={s._id} value={s.slug}>{t(s.name)}</option>)}</optgroup>
          ))}
        </Select>
      </div>
      <div className="relative">
        <MapPin className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <Select aria-label={t('hero.area')} value={area} onChange={(e) => setArea(e.target.value)} className="!ps-9">
          <option value="">{t('hero.area')}</option>
          {AREAS.map((a) => <option key={a} value={a}>{t(a)}</option>)}
        </Select>
      </div>
      <Button type="submit" size="lg" className="sm:!rounded-xl">{t('hero.cta')} <ArrowRight className="h-4 w-4 rtl:rotate-180" /></Button>
    </form>
  );
}

function HeroCollage() {
  const [i, setI] = useState(1);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % STATUS_FLOW.length), 2600);
    return () => clearInterval(id);
  }, []);
  const status = STATUS_FLOW[i];
  return (
    <div className="relative mx-auto h-[440px] w-full max-w-md sm:h-[480px] lg:max-w-none" dir="ltr">
      <div className="float absolute left-0 top-2 z-10 -rotate-6"><div className="card flex items-center gap-2 bg-marigold px-3 py-2 text-[#17130F]"><ServiceIcon name="snowflake" className="h-5 w-5" /><div><div className="text-[10px] font-extrabold uppercase">{t('AC Repair')}</div><div className="font-display text-lg font-extrabold leading-none">{t('from Rs 2,500')}</div></div></div></div>
      <div className="float absolute -right-1 top-10 z-10 rotate-3"><div className="card flex items-center gap-2 bg-peacock px-3 py-2 text-white"><BadgeCheck className="h-5 w-5" /><span className="text-sm font-extrabold">{t('ID-verified')}</span></div></div>

      <div className="card hero-card absolute inset-x-0 top-24 mx-auto w-[94%] rotate-1 p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-muted">{t('Live booking')}</div>
            <div className="tag-mono text-base">{t('SH-2026-0001')}</div>
          </div>
          <span className="rounded-full border-2 border-edge bg-marigold px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-[#17130F]">{t(status)}</span>
        </div>
        <Tracker status={status} compact />
        <div className="mt-1 flex items-center justify-between border-t-2 border-dashed border-edge/40 pt-3 text-sm">
          <div className="flex items-center gap-2"><Avatar name="Rizwan Zaidi" size={30} /><span className="font-bold">{t('Rizwan Zaidi')}</span></div>
          <span className="flex items-center gap-1 font-bold"><Star className="h-4 w-4 fill-marigold" />4.6</span>
        </div>
      </div>

      <div className="float absolute -left-2 bottom-10 z-10 -rotate-3"><div className="card flex items-center gap-2 bg-surface px-3 py-2"><span className="grid h-8 w-8 place-items-center rounded-full border-2 border-edge bg-sky"><Wallet className="h-4 w-4 text-[#17130F]" /></span><div><div className="text-[10px] font-extrabold uppercase text-muted">{t('Paid · Wallet')}</div><div className="font-display font-extrabold leading-none">{t('Rs 3,400')}</div></div></div></div>
      <div className="float absolute -right-2 bottom-2 z-10 rotate-6"><div className="card flex items-center gap-2 bg-rose px-3 py-2 text-[#17130F]"><BellRing className="h-4 w-4" /><span className="text-xs font-extrabold">{t('Provider is on the way!')}</span></div></div>
    </div>
  );
}

export default function Home() {
  const t = useT();
  const root = useRef(null);
  const user = useSelector((s) => s.auth.user);
  const { data: svcData } = useFetch('/services');
  const { data: stats } = useFetch('/public/stats');
  const { data: top, loading: topLoading } = useFetch('/providers', { sort: 'rating', limit: 6, minRating: 4.4 });
  const { data: voices } = useFetch('/public/testimonials');
  const services = svcData?.items || [];

  useReveal(root, [services.length, top?.items?.length, voices?.items?.length]);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      tl.from('.hero-pill', { y: 20, opacity: 0, duration: 0.6 })
        .from('.hero-line', { yPercent: 110, rotate: 3, duration: 0.9, stagger: 0.12 }, '-=0.3')
        .from('.hero-sub', { y: 20, opacity: 0, duration: 0.7 }, '-=0.5')
        .from('.hero-form', { y: 30, opacity: 0, duration: 0.7 }, '-=0.5')
        .from('.hero-card', { y: 60, opacity: 0, rotate: -6, duration: 1 }, '-=1.1')
        .from('.float', { scale: 0, opacity: 0, duration: 0.6, stagger: 0.1, ease: 'back.out(2)' }, '-=0.6');
      gsap.utils.toArray('.float').forEach((el, i) => gsap.to(el, { y: i % 2 ? 12 : -12, duration: 2.2 + i * 0.35, repeat: -1, yoyo: true, ease: 'sine.inOut' }));
    }, root);
    return () => ctx.revert();
  }, []);

  const steps = [
    { icon: Search, title: t('Choose'), text: t('Pick a service and a verified provider in your area. Prices shown up-front.') },
    { icon: CalendarCheck, title: t('Book a slot'), text: t('See real open slots. Two people can never grab the same one.') },
    { icon: CreditCard, title: t('Pay by wallet'), text: t('One tap. Retry-safe — you are never charged twice for the same booking.') },
    { icon: BellRing, title: t('Track live'), text: t('Accepted → on the way → done. Updates arrive the second they happen.') },
  ];

  return (
    <div ref={root}>
      {/* HERO */}
      <section className="relative overflow-hidden border-b-2 border-edge">
        <Jaali className="text-ink/[0.07]" id="jaali-hero" />
        <div className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full border-2 border-edge bg-rose/40" />
        <div className="container-x relative grid items-center gap-10 py-10 lg:grid-cols-12 lg:py-20">
          <div className="lg:col-span-7">
            <span className="sticker hero-pill -rotate-2"><span className="h-2 w-2 animate-pulse rounded-full bg-chili" /> {t('hero.eyebrow')}</span>
            <h1 className="mt-5 text-[clamp(2.7rem,8.2vw,6.4rem)] font-extrabold leading-[0.95]">
              <span className="block overflow-hidden pb-1"><span className="hero-line inline-block">{t('hero.title1')}</span></span>
              <span className="mt-1 block overflow-hidden py-1 pe-2"><span className="hero-line inline-block -rotate-1 rounded-xl border-2 border-edge bg-marigold px-3 text-[#17130F] shadow-hard">{t('hero.title2')}</span></span>
            </h1>
            <p className="hero-sub mt-6 max-w-xl text-lg text-muted">{t('hero.sub')}</p>
            <div className="hero-form"><HeroSearch services={services} /></div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Magnetic><Button to={user ? '/app' : '/register'} size="lg" variant="ink">{user ? t('nav.dashboard') : t('nav.join')} <ArrowRight className="h-4 w-4 rtl:rotate-180" /></Button></Magnetic>
              {!user && <Button to="/register?role=provider" size="lg" variant="outline">{t('hero.cta2')}</Button>}
            </div>
          </div>
          <div className="lg:col-span-5"><HeroCollage /></div>
        </div>
        <div className="container-x relative pb-10">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Verified providers', stats?.providers, ''],
              ['Happy customers', stats?.customers, '+'],
              ['Jobs completed', stats?.completed, '+'],
              ['Average rating', stats?.avgRating, '★', 1],
            ].map(([label, v, suf, dec]) => (
              <div key={label} className="card-flat bg-surface/80 px-4 py-3 backdrop-blur">
                <dd className="font-display text-3xl font-extrabold">{v != null ? <CountUp to={v} suffix={suf} decimals={dec || 0} /> : <Skeleton className="h-8 w-20" />}</dd>
                <dt className="text-xs font-bold uppercase tracking-wider text-muted">{t(label)}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="border-b-2 border-edge bg-ink py-4 text-bg" aria-hidden="true">
        <Marquee items={services.length ? services.map((s) => t(s.name)) : ['AC Repair', 'Electrician', 'Plumber', 'GP Consultation', 'Quran Tutor', 'Electricity Bill', 'Coding Class'].map((x) => t(x))} />
      </div>

      {/* CATEGORIES */}
      <section className="container-x pt-20">
        <SectionTitle eyebrow={t('17 services')} title={t('sec.cats')} sub={t('Four worlds, one app. Tap a world to see what is inside.')} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" data-stagger>
          {CATEGORIES.map((c) => {
            const list = services.filter((s) => s.category === c);
            return (
              <Link key={c} to={`/services?category=${encodeURIComponent(c)}`} className={cx('card card-hover group relative flex min-h-[290px] flex-col overflow-hidden p-5 text-[#17130F]', catBg[CAT_COLOR[c]])}>
                <Jaali className="text-[#17130F]/15" id={`j-${c.length}`} />
                <div className="relative mb-4 grid h-12 w-12 place-items-center rounded-xl border-2 border-edge bg-surface text-ink shadow-hard-sm transition group-hover:-rotate-6">
                  <ServiceIcon name={list[0]?.icon} />
                </div>
                <h3 className="relative text-2xl font-extrabold leading-tight">{t(c)}</h3>
                <ul className="relative mt-3 space-y-1 text-sm font-semibold">
                  {list.slice(0, 5).map((s) => <li key={s._id} className="flex items-center gap-2"><ServiceIcon name={s.icon} className="h-3.5 w-3.5" />{t(s.name)}</li>)}
                </ul>
                <div className="relative mt-auto flex items-center justify-between pt-4 text-sm font-extrabold">{list.length} {t('services')} <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" /></div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* HOW */}
      <section className="container-x pt-24">
        <SectionTitle eyebrow={t('4 easy steps')} title={t('sec.how')} />
        <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" data-stagger>
          {steps.map((s, i) => (
            <li key={s.title} className={cx('card relative p-6', i % 2 ? 'lg:translate-y-6' : '')}>
              <span className="absolute -top-4 start-5 grid h-9 w-9 place-items-center rounded-full border-2 border-edge bg-ink font-mono text-sm font-bold text-bg">{i + 1}</span>
              <s.icon className="mb-4 mt-2 h-9 w-9" strokeWidth={2.2} />
              <h3 className="text-2xl font-extrabold">{t(s.title)}</h3>
              <p className="mt-2 text-sm text-muted">{t(s.text)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* LIVE */}
      <section className="container-x pt-28">
        <div className="card relative overflow-hidden bg-ink p-6 text-bg sm:p-10" data-reveal>
          <Jaali className="text-bg/10" id="j-live" />
          <div className="relative grid items-center gap-10 lg:grid-cols-2">
            <div>
              <span className="sticker rotate-1">{t('Socket.IO · real-time')}</span>
              <h2 className="mt-4 text-4xl font-extrabold leading-[1.02] sm:text-6xl">{t('sec.live')}</h2>
              <p className="mt-4 max-w-md text-bg/70">{t('Your provider accepts — your screen changes. Nobody refreshes anything. Every update is also saved as a notification, with an unread count, so you never miss one.')}</p>
              <ul className="mt-6 space-y-3 text-sm font-semibold">
                {['Provider gets new-job alerts instantly', 'Customer sees every status change live', 'Full status history — saved, never editable'].map((x) => (
                  <li key={x} className="flex items-center gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-marigold text-[#17130F]"><Zap className="h-3.5 w-3.5" /></span>{t(x)}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border-2 border-bg/80 bg-surface p-5 text-ink shadow-hard-lg" dir="ltr">
              <div className="mb-2 flex items-center justify-between"><span className="tag-mono">{t('SH-2026-0001')}</span><span className="sticker !py-0.5">{t('Live')}</span></div>
              <LoopTracker />
            </div>
          </div>
        </div>
      </section>

      {/* TOP PROVIDERS */}
      <section className="container-x pt-28">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionTitle eyebrow={t('ID-checked')} title={t('sec.top')} className="!mb-0" />
          <Button to="/providers" variant="outline">{t('All providers')} <ArrowRight className="h-4 w-4 rtl:rotate-180" /></Button>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" data-stagger>
          {topLoading ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-60" />) : top?.items?.map((p) => <ProviderCard key={p._id} p={p} />)}
        </div>
      </section>

      {/* VOICES */}
      {voices?.items?.length > 0 && (
        <section className="pt-28">
          <div className="container-x"><SectionTitle eyebrow={t('Real reviews')} title={t('sec.voices')} /></div>
          <div className="no-scrollbar flex snap-x gap-5 overflow-x-auto px-4 pb-6 sm:px-6 lg:px-[max(2rem,calc((100vw-80rem)/2+2rem))]" data-stagger>
            {voices.items.map((v, i) => (
              <figure key={i} className={cx('card w-[300px] shrink-0 snap-start p-5', i % 3 === 0 ? 'bg-marigold/25' : i % 3 === 1 ? 'bg-sky/20' : 'bg-rose/20')}>
                <div className="flex gap-0.5">{Array.from({ length: v.rating }).map((_, k) => <Star key={k} className="h-4 w-4 fill-marigold" />)}</div>
                <blockquote className="mt-3 text-base font-semibold leading-snug">“{v.comment}”</blockquote>
                <figcaption className="mt-4 flex items-center gap-2 text-xs"><Avatar name={v.name} size={28} /><span><b>{v.name}</b> · {t(v.area)}<br /><span className="text-muted">{t(v.service)}</span></span></figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* PROVIDER CTA */}
      <section className="container-x pt-24">
        <div className="card relative overflow-hidden bg-marigold p-8 text-[#17130F] sm:p-12" data-reveal>
          <Jaali className="text-[#17130F]/15" id="j-cta" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
            <div>
              <h2 className="text-4xl font-extrabold leading-[1.02] sm:text-6xl">{t('Skilled? Get booked.')}</h2>
              <p className="mt-3 max-w-lg text-base font-medium sm:text-lg">{t('Apply with your documents, get the Verified badge, publish your availability and receive paid jobs — with instant job alerts.')}</p>
              <div className="mt-6 flex flex-wrap gap-3"><Button to="/register?role=provider" variant="ink" size="lg">{t('Apply as a provider')}</Button><Button to="/help" variant="outline" size="lg">{t('How verification works')}</Button></div>
            </div>
            <ul className="space-y-2 text-sm font-bold">
              {[[ShieldCheck, 'Admin-verified badge builds trust'], [Smartphone, 'New-job alerts in real time'], [Wallet, '90% of every job paid to your wallet']].map(([I, x]) => (
                <li key={x} className="flex items-center gap-3 rounded-xl border-2 border-edge bg-surface px-4 py-3 shadow-hard-sm"><I className="h-5 w-5" />{t(x)}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-x grid gap-10 pt-28 lg:grid-cols-[1fr_1.4fr]">
        <div><SectionTitle eyebrow={t('Help centre')} title={t('sec.faq')} sub={t('Straight from our policy sheet.')} /><Button to="/help" variant="outline">{t('All policies')}</Button></div>
        <div data-reveal><FaqList items={FAQ.slice(0, 5)} /></div>
      </section>
    </div>
  );
}

function LoopTracker() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % (STATUS_FLOW.length + 1)), 2200);
    return () => clearInterval(id);
  }, []);
  const status = STATUS_FLOW[Math.min(i, STATUS_FLOW.length - 1)];
  return (
    <>
      <Tracker status={status} />
      <div className="rounded-xl border-2 border-edge bg-soft p-3 text-sm">
        <div className="flex items-center gap-2 font-bold"><BellRing className="h-4 w-4 text-chili" /> {t('Mr. Rizwan')} {status === 'Requested' ? t('received your request') : status === 'Accepted' ? t('accepted your booking') : status === 'On the way' ? t('is on the way') : status === 'In Progress' ? t('started the job') : t('completed the job')}</div>
        <div className="mt-0.5 text-xs text-muted">{t('Just now · saved to notifications')}</div>
      </div>
      <div className="mt-3 flex items-center justify-between text-sm"><span className="text-muted">{t('Total')}</span><b className="font-display text-xl">{pkr(3400)}</b></div>
    </>
  );
}
