import { Link } from 'react-router-dom';
import { ArrowUp, Mail, MapPin, Phone } from 'lucide-react';
import { Logo, Marquee } from '../ui/index.jsx';
import { t, useT } from '../../lib/i18n.js';
import { AREAS, CATEGORIES } from '../../lib/format.js';
import { LangToggle, ThemeToggle } from './Navbar.jsx';

export default function Footer() {
  const t = useT();
  return (
    <footer className="no-print mt-24 border-t-2 border-edge bg-ink text-bg">
      <div className="border-b-2 border-edge bg-marigold py-3 text-[#17130F]">
        <Marquee speed={28} items={['Book', 'Pay', 'Track', 'Repeat', 'Ghar ka kaam', 'Aasaan', 'Verified', 'Karachi'].map((x) => t(x))} />
      </div>

      <div className="container-x relative overflow-hidden py-14">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="[&_span]:text-bg [&_.text-muted]:text-bg/60"><Logo /></div>
            <p className="mt-4 max-w-xs text-sm text-bg/70">{t('foot.tag')} {t('Home services, health, bills and tutoring — booked, paid and tracked in one place, in Urdu or English.')}</p>
            <ul className="mt-5 space-y-2 text-sm text-bg/80">
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-marigold" /> {t('Ibn-e-Adam Campus, Karachi')}</li>
              <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-marigold" /> {t('021-111-SAHULAT (demo)')}</li>
              <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-marigold" /> {t('help@sahulat.pk (demo)')}</li>
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            <div>
              <h4 className="mb-3 font-display text-lg font-extrabold text-marigold">{t('Services')}</h4>
              <ul className="space-y-2 text-sm text-bg/80">
                {CATEGORIES.map((c) => <li key={c}><Link className="hover:text-marigold hover:underline" to={`/services?category=${encodeURIComponent(c)}`}>{t(c)}</Link></li>)}
              </ul>
            </div>
            <div>
              <h4 className="mb-3 font-display text-lg font-extrabold text-marigold">{t('Sahulat')}</h4>
              <ul className="space-y-2 text-sm text-bg/80">
                <li><Link className="hover:text-marigold hover:underline" to="/providers">{t('Find a provider')}</Link></li>
                <li><Link className="hover:text-marigold hover:underline" to="/register">{t('Join as a provider')}</Link></li>
                <li><Link className="hover:text-marigold hover:underline" to="/track">{t('Track a booking')}</Link></li>
                <li><Link className="hover:text-marigold hover:underline" to="/help">{t('Help & policies')}</Link></li>
                <li><Link className="hover:text-marigold hover:underline" to="/login">{t('Log in')}</Link></li>
              </ul>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <h4 className="mb-3 font-display text-lg font-extrabold text-marigold">{t('We serve')}</h4>
              <div className="flex flex-wrap gap-1.5">
                {AREAS.map((a) => <Link key={a} to={`/providers?area=${encodeURIComponent(a)}`} className="rounded-full border border-bg/30 px-2.5 py-1 text-xs hover:border-marigold hover:bg-marigold hover:text-[#17130F]">{t(a)}</Link>)}
              </div>
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="pointer-events-none mt-12 select-none text-center font-display text-[22vw] font-extrabold leading-[0.8] tracking-tighter text-bg/[0.07] lg:text-[15rem]" dir="ltr">{t('sahulat')}</div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-bg/20 pt-6 text-xs text-bg/60">
          <p>{t('© 2026 Sahulat ·')} {t('foot.rights')}</p>
          <div className="flex items-center gap-2 text-ink">
            <LangToggle className="!h-9" /><ThemeToggle className="!h-9 !w-9" />
            <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="btn btn-primary h-9 !px-3" aria-label={t('Back to top')}><ArrowUp className="h-4 w-4" /></button>
          </div>
        </div>
      </div>
    </footer>
  );
}
