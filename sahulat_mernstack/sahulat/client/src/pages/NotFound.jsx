import { Button } from '../components/ui/index.jsx';
import { Rickshaw } from '../components/ui/Tracker.jsx';
import { t } from '../lib/i18n.js';

export default function NotFound() {
  return (
    <div className="container-x grid min-h-[65vh] place-items-center py-16 text-center">
      <div>
        <Rickshaw cancelled className="mx-auto h-24 w-auto animate-wiggle" />
        <div className="mt-4 font-display text-[7rem] font-extrabold leading-none sm:text-[10rem]">404</div>
        <h1 className="text-2xl font-extrabold">{t('Yeh rasta band hai.')}</h1>
        <p className="mt-1 text-muted">{t('This road does not lead anywhere. Let\'s get you back.')}</p>
        <div className="mt-6 flex justify-center gap-3"><Button to="/">{t('Go home')}</Button><Button to="/providers" variant="outline">{t('Find a provider')}</Button></div>
      </div>
    </div>
  );
}
