import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import api from '../lib/api.js';
import { t } from '../lib/i18n.js';
import { fetchNotifications, pushLive, setUnread } from '../store/notifSlice.js';
import { fetchMe } from '../store/authSlice.js';

const FAST = 4000; // tab visible
const SLOW = 30000; // tab hidden: keep the badge roughly fresh without wasting requests

/**
 * Real-time without WebSockets (so the API can run on Vercel serverless).
 * While logged in we ask GET /api/live/poll every few seconds:
 *  - new notifications → Redux (bell + unread count) and a toast
 *  - changed bookings   → re-broadcast as a window event so any open page refreshes itself
 * Polling pauses to a slow rate when the tab is hidden and fires immediately when you come back.
 */
export default function LiveBridge() {
  const dispatch = useDispatch();
  const token = useSelector((s) => s.auth.token);
  const userId = useSelector((s) => s.auth.user?._id);
  const role = useSelector((s) => s.auth.user?.role);

  useEffect(() => {
    if (!token || !userId) return undefined;
    let stop = false;
    let timer;
    let since = null;
    const seen = new Set();
    const seenBooking = new Map();

    const tick = async () => {
      if (stop) return;
      try {
        const { data } = await api.get('/live/poll', { params: since ? { since } : {} });
        if (stop) return;
        // Overlap by 2 s so nothing falls between two polls; duplicates are filtered below.
        since = new Date(new Date(data.serverTime).getTime() - 2000).toISOString();

        // newest first from the API → show oldest first
        [...data.notifications].reverse().forEach((n) => {
          if (seen.has(n._id)) return;
          seen.add(n._id);
          dispatch(pushLive({ notification: n, unread: data.unread }));
          toast(`${t(n.title)}${n.body ? ' — ' + t(n.body) : ''}`, { icon: '🔔', duration: 5000, className: 'toast-card' });
          if (n.type === 'payment' && role !== 'admin') dispatch(fetchMe());
        });
        if (!data.notifications.length) dispatch(setUnread(data.unread));

        data.bookings.forEach((b) => {
          if (seenBooking.get(b._id) === b.updatedAt) return;
          seenBooking.set(b._id, b.updatedAt);
          window.dispatchEvent(new CustomEvent('sahulat:booking', { detail: b }));
        });
      } catch {
        /* offline or API restarting: just try again on the next tick */
      }
      timer = setTimeout(tick, document.hidden ? SLOW : FAST);
    };

    dispatch(fetchNotifications());
    tick();
    const onVisible = () => {
      if (!document.hidden) { clearTimeout(timer); tick(); }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [token, userId, role, dispatch]);

  return null;
}
