# Sahulat — fix MongoDB, run locally, deploy on Vercel

## 1. Fix "MongoDB / timeout / no providers / demo login fails" (do this first)

`.env.example` points to `mongodb://127.0.0.1:27017/sahulat` = a MongoDB **on your own PC**. If MongoDB isn't installed/running there, every request hangs and times out. Use **MongoDB Atlas** (free):

1. atlas → create free **M0** cluster → *Database Access* → add a user (simple password, letters+numbers only).
2. *Network Access* → **Add IP Address → Allow access from anywhere (0.0.0.0/0)**. (Missing this is the #1 cause.)
3. *Connect → Drivers* → copy the URI and put the DB name `sahulat` before the `?`:
   `MONGO_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/sahulat?retryWrites=true&w=majority`
4. Paste into `server/.env` (copy of `.env.example`). Set `JWT_SECRET` to any long text.
5. `cd server && npm install && npm run dev` → terminal now says `✓ MongoDB connected` and, on an empty DB, imports the data pack by itself (providers + demo accounts). If it can't connect it prints the exact reason every 5 s.
6. Check: open http://localhost:5000/api/health → should show `"seeded": true`.
7. `cd client && npm install && npm run dev` → http://localhost:5173. Demo password: `Sahulat@123`.

Manual re-import any time: `cd server && npm run seed`.

## 2. What changed
- **Urdu**: every page now translates (text, buttons, errors, dates, prices, notifications, FAQ). Dictionary: `client/src/lib/ur.js`.
- **Real-time**: Socket.IO removed → polling every 4 s (`server/src/controllers/live.js`, `client/src/components/LiveBridge.jsx`). Works on Vercel.
- **Google login**: `Continue with Google` on Login + Register.
- **Self-healing DB**: auto-seeds when empty; clear error messages.

## 3. Google login setup
Google Cloud Console → APIs & Services → Credentials → Create **OAuth client ID → Web application**.
Authorized JavaScript origins: `http://localhost:5173` and your Vercel client URL.
Put the Client ID in `server/.env` → `GOOGLE_CLIENT_ID=...` and `client/.env` → `VITE_GOOGLE_CLIENT_ID=...` (same value).

## 4. Deploy on Vercel (two projects from one GitHub repo)
**A. API** — Vercel → Add New Project → import repo → **Root Directory: `server`** → Framework: Other.
Environment variables: `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (= your client URL, add after step B), `GOOGLE_CLIENT_ID`, `ADMIN_INVITE_CODE`. Deploy → open `https://<api>.vercel.app/api/health`.
**B. Client** — Add New Project → same repo → **Root Directory: `client`** → Framework: Vite.
Env: `VITE_API_URL=https://<api>.vercel.app` (no trailing slash), `VITE_GOOGLE_CLIENT_ID`. Deploy.
**C.** Go back to API project → set `CLIENT_URL` to the client URL → Redeploy. Add the client URL to Google's authorized origins.
Tip: first request on an empty DB imports the data pack (can take ~20 s); or run `npm run seed` once locally with the Atlas URI.
