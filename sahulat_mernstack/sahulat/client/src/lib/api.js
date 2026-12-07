import axios from 'axios';
import { t } from './i18n.js';

export const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const TOKEN_KEY = 'sahulat_token';

const api = axios.create({ baseURL: `${API_ORIGIN}/api`, timeout: 20000 });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem(TOKEN_KEY);
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    // Expired / invalid session anywhere in the app → clean logout
    if (err.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new CustomEvent('sahulat:unauthorized'));
    }
    return Promise.reject(err);
  }
);

export const errMsg = (e, fallback = 'Something went wrong. Please try again') => {
  if (e?.code === 'ERR_NETWORK') return t('Cannot reach the server. Is the API running?');
  if (e?.code === 'ECONNABORTED') return t('The server took too long to answer. Check that the API and MongoDB are running.');
  return t(e?.response?.data?.message || fallback);
};

/** Uploaded files are served by the API (relative `/uploads/...`) or Cloudinary (absolute). */
export const assetUrl = (u) => (!u ? '' : /^https?:/.test(u) ? u : `${API_ORIGIN}${u}`);

/** Download a file endpoint with the auth header (CSV / PDF export). */
export async function download(path, params, fallbackName) {
  const res = await api.get(path, { params, responseType: 'blob' });
  const cd = res.headers['content-disposition'] || '';
  const name = /filename="?([^"]+)"?/.exec(cd)?.[1] || fallbackName;
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default api;
