# Sahulat · سہولت — services platform (MERN, real-time via polling)

> **FemHack 2026 × Saylani IT · Task MWAD-F (Final, Batch 18)** — one app for everyday services in Karachi.
> Customers book home & health services, providers manage jobs in real time, admins run the marketplace.
> Every sensitive action is checked **on the backend** by role *and* ownership.

**Design idea — "Karachi bazaar meets truck art".** Warm paper (*Chai*) and midnight (*Raat*) themes, thick ink outlines with hard offset shadows,
a jaali (lattice) texture, marigold/chili/peacock/rose palette, and an auto-rickshaw that **drives along the route as your booking moves**
(Requested → Accepted → On the way → In Progress → Completed). Fully bilingual (English / اردو with real RTL).

---

## 1 · Quick start

Requirements: Node 18+, MongoDB (local or Atlas).

```bash
# 1) API
cd server
cp .env.example .env        # set MONGO_URI + JWT_SECRET
npm install
npm run seed                # imports the Sahulat Data Pack + creates demo accounts
npm run dev                 # http://localhost:5000

# 2) Web app (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173  (Vite proxies /api, /uploads)
```

### Demo accounts (password for all: `Sahulat@123`)

| Role | Email | What you get |
|---|---|---|
| Customer | `customer@sahulat.pk` | Areeba Memon · wallet Rs 25,000 · live bookings at every status |
| Provider | `provider@sahulat.pk` | Verified, busy provider (from data pack) · incoming job to accept |
| Pending provider | `newprovider@sahulat.pk` | Application waiting for admin approval (shows the verification flow) |
| Admin | `admin@sahulat.pk` | Dashboard, verification queue, exports |

The login page has **one-click demo buttons** for all four. The 1,200 data-pack customers and 180 providers are also real accounts with the same password
(providers: `<name>.<id>@sahulat.pk`, e.g. `mahnoor-javed.p0001@sahulat.pk`).
New admins can only register with the invite code (`ADMIN_INVITE_CODE`, default `SAHULAT-ADMIN-2026`).

### 90-second live demo (request → completion with live updates)
1. Window A: log in as **customer** → *Find a provider* → choose a provider → pick a slot → confirm. A tracking number `SH-2026-xxxx` is issued.
2. Window B (incognito): log in as that **provider**. A new-job toast + bell badge appear instantly. Open the job → **Accept**.
3. Window A: the rickshaw moves and a notification arrives — nobody refreshed. Press **Pay** (wallet). Try pressing it twice: no double charge.
4. Window B: *I'm on my way → Start the job → Mark completed* (payout lands in the provider wallet).
5. Window A: leave a review, open the **receipt** (QR → public tracking page). Window C: **admin** dashboard shows it in the charts.

---

## 2 · Requirements checklist (from the task paper)

| # | Requirement | Where |
|---|---|---|
| 1 | JWT login, **bcrypt**, roles Customer/Provider/Admin | `controllers/auth.js`, `middleware/auth.js` |
| 1 | Admin sign-up **only with invite code** (constant-time compare) | `controllers/auth.js` |
| 1 | Middleware checks **role and ownership** on every protected route | `authorize()` in routes · `services/access.js → loadBooking()` |
| 2 | Provider applies with documents (**Multer**), admin verifies/rejects, **Verified badge** | `controllers/providers.js`, `admin.js`, `pages/provider/Verification.jsx`, `pages/admin/Providers.jsx` |
| 3 | Booking with tracking no. **SH-2026-0001**; 6 statuses; history **saved & never editable** | `models/Counter.js`, `services/bookingFlow.js`, `models/BookingEvent.js` (append-only; update/delete hooks throw) |
| 4 | **Socket.IO** with JWT-authenticated sockets; live status; provider new-job alerts | `controllers/live.js`, `components/LiveBridge.jsx` (polling, no WebSockets) |
| 4 | Notifications stored in MongoDB, **unread count**, mark-as-read | `models/Notification.js`, `controllers/notifications.js` |
| 5 | Simulated **wallet** payment with **idempotency**; receipt page per booking | `controllers/payments.js`, `pages/customer/Receipt.jsx` |
| 6 | Admin dashboard: bookings by status/category/area, revenue (simulated), search & filters | `controllers/admin.js`, `pages/admin/Dashboard.jsx`, `pages/Bookings.jsx` |
| ★ | **QR code** on each receipt → public tracking page with limited info | `Receipt.jsx` → `/track/:token` (`controllers/catalog.js → track`) |
| ★ | **Reviews** with rating aggregation | `controllers/reviews.js` (atomic running average), provider rating bars |
| ★ | **CSV / PDF export** | `GET /api/admin/export/bookings.csv` · `report.pdf` (formula-injection safe CSV) |
| ★ | **Provider availability calendar**, slot conflicts prevented | `models/Availability.js` (unique index + atomic claim), `Availability.jsx` |

### Extra bonuses
Dark/light theme (no-flash) · English/Urdu with RTL · GSAP (hero timeline, scroll reveals, magnetic CTA, rickshaw motion, counters, page transitions, bell wiggle) ·
profiles (avatar upload, password change) · bell dropdown + notifications page · responsive from 320px up (bottom nav on phones) · skeletons/empty/error states ·
public route to **track by link** · wallet top-ups with idempotency · refunds on cancellation (late-cancel fee per policy) · provider payouts (10% commission) ·
FAQ/help centre grounded in the policy sheet · flagged-fraud payments excluded from revenue · accessible (skip link, focus rings, aria, reduced-motion).

---

## 3 · How the hard parts work

**Role + ownership.** `protect` verifies the JWT and loads the *current* user (role comes from the DB). `authorize(...)` gates by role. Every booking route calls
`loadBooking(user, id)` which returns 403 unless the user is that booking's customer, its provider, or an admin. Notifications are filtered by `{user: req.user._id}`.

**Lifecycle.** `FLOW` defines legal transitions. `transition()` does a compare-and-set (`findOneAndUpdate({_id, status: from})`) so two simultaneous clicks cannot both win,
then appends a `BookingEvent`. Only the assigned provider may move a job forward; customers may cancel before *On the way*; admins may cancel.
`BookingEvent` is a separate collection whose update/delete hooks throw — history cannot be edited through the app.

**Double-booking.** `Availability` has a unique `(provider, date, slot)` index. Booking *claims* a slot with `findOneAndUpdate({…, booking: null}, {booking: id})` — exactly one concurrent request succeeds.
Providers cannot remove booked slots. Cancelling releases the slot.

**Idempotent payment.** Client sends `Idempotency-Key` (re-used on retry). Server: (1) unique index on the key — replays return the original result with `replayed: true`;
(2) unique partial index allows one `success` payment per booking; (3) balance check + decrement is one atomic `findOneAndUpdate`. Failures reverse the debit.

**Real-time.** Sockets authenticate in the handshake with the same JWT. Users join `user:<id>` (admins also `admin`). Booking changes are pushed to customer, provider and admins;
each important event is also stored as a notification and pushed with the new unread count.

---

## 4 · Folder map
```
server/src  config · models · controllers · routes · middleware (auth, upload, error) · services (bookingFlow, notify, wallet, access) · seed · data (CSV pack)
client/src  pages (public, customer, provider, admin) · components (ui, layout) · store (auth, ui, notif) · lib (api, i18n, format) · hooks (gsap, fetch)
postman/    Sahulat.postman_collection.json      docs/architecture.svg
```
Architecture diagram: [`docs/architecture.svg`](docs/architecture.svg)

```mermaid
flowchart LR
  UI[React + Vite · Redux · GSAP] -- REST/Axios + JWT --> API[Express API]
  UI <-- WebSocket (JWT handshake) --> IO[Socket.IO]
  API --> MW[helmet · CORS · rate-limit · zod → protect → authorize → ownership]
  MW --> SVC[bookingFlow · wallet · notify]
  SVC --> DB[(MongoDB)]
  SVC --> IO
  API -- Multer --> FS[(Cloudinary / local uploads)]
```

## 5 · API (Postman collection included)
`POST /auth/register|login` · `GET /auth/me` · `GET /providers` · `PUT /providers/me/application` · `GET|PUT /availability/me` · `POST /bookings` · `GET /bookings` ·
`GET /bookings/:id` · `PATCH /bookings/:id/status` · `POST /bookings/:id/pay` · `GET /bookings/:id/receipt` · `GET /wallet` · `POST /wallet/topup` ·
`GET /notifications` · `PATCH /notifications/:id/read|read-all` · `POST /reviews` · `GET /public/track/:token` · `/admin/*` (stats, users, providers, exports).
Import `postman/Sahulat.postman_collection.json`; it logs in as each role, chains IDs and includes negative tests (no invite code → 403, illegal transition → 409, wrong role → 403, replayed payment).

## 6 · Data pack usage
`npm run seed` imports `services`, `customers`, `providers`, `bookings` (8,073, with generated status history), `payments` (fraud-flagged kept but excluded from revenue), `reviews` and `provider_availability`
(6–12 Dec 2026, plus generated slots to 31 Dec so booking always works). Data-pack *No-show* bookings become *Cancelled* with a no-show flag. Only the clean files are used. Sample CNIC/certificate images are synthetic placeholders.

## 7 · Deploy
* **API** (Render/Railway/Fly): set `MONGO_URI` (Atlas), `JWT_SECRET`, `CLIENT_URL` (your Vercel URL), `ADMIN_INVITE_CODE`, optional `CLOUDINARY_*`. Use a host that supports WebSockets.
* **Web** (Vercel): root `client`, build `npm run build`, env `VITE_API_URL=https://<your-api>`. `vercel.json` already rewrites to `index.html`. Run `npm run seed` once against Atlas.

## 8 · Security notes
bcrypt (`bcryptjs`, cost 10) · JWT 7d · same error for unknown email/wrong password · rate-limited auth · helmet + CORS allow-list · zod validation · Mongo `$` operators never reach queries (all inputs are validated/escaped; regex input escaped) ·
upload allow-list (JPG/PNG/WEBP/PDF, 5 MB) · CSV cells neutralise `=+-@` · no secrets committed (`.env.example` only).

## 9 · AI tools declaration (per rules)
This project was built with an AI coding assistant (Claude). All code was reviewed by the submitter; **you must be able to explain every line** — start with the "How the hard parts work" section above.

## 10 · Known limitations (honest report)
* Payments are simulated (no gateway). Top-ups are fake credit.
* Seeded historical data contains many old *Requested / In Progress* bookings from 2025 (that is what the data pack contains) — they show in admin charts but are not "live".
* The public tracking page polls every 12 s (no login → no socket).
* Not covered by automated tests; use the Postman collection for API checks.
* The code was written offline: **run `npm install` and `npm run seed`, then smoke-test the 90-second demo above before presenting** and fix any small environment issue that shows up.
