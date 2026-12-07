import { useCallback, useEffect, useRef, useState } from 'react';
import api, { errMsg } from '../lib/api.js';

/** Tiny data hook: const { data, loading, error, reload, setData } = useFetch('/path', params) */
export default function useFetch(url, params, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, loading: enabled, error: null });
  const key = JSON.stringify([url, params]);
  const seq = useRef(0);

  const load = useCallback(
    async (silent = false) => {
      if (!enabled || !url) return;
      const id = ++seq.current;
      if (!silent) setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const { data } = await api.get(url, { params });
        if (id === seq.current) setState({ data, loading: false, error: null });
      } catch (e) {
        if (id === seq.current) setState((s) => ({ data: silent ? s.data : null, loading: false, error: errMsg(e) }));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, enabled]
  );

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load, setData: (updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })) };
}
