# Califnco Aqua — Full-Stack Water Purifier E-Commerce + AI Automation

Complete **₹0-cost** solution for the **Califnco Software Developer Round 1 Technical Assignment**:
- **Android Mobile App** (`mobile-app/`) — React Native (Expo) with Customer + Dealer roles, 52 realistic water purifier SKUs, OpenStreetMap picker, Razorpay Test Mode checkout, Image Lightbox Zoom, Dark Mode, Referral System, Service Booking, and live Firestore sync.
- **Admin Web Panel** (`admin-web/`) — React + Vite + Tailwind deployed on **Vercel**, with live Firestore `onSnapshot` sync (orders appear instantly without refresh!), Dealer approvals, Service Desk, Catalog Manager (with one-click 52-SKU seeding), and Push Alert Broadcasts.
- **AI Automation** (`automation/`) — Importable **n8n** daily Instagram workflow (Gemini caption/hashtags + Hugging Face AI image + ImgBB hosting + Meta Graph API) + **Bonus WAHA WhatsApp Status workflow**.
- **Shared Firebase Backend** (`firebase/`) — Security rules, composite indexes, and one-command seed script.

---

## Project Structure
```
califnco-aqua/
├── admin-web/        # React + Vite + Tailwind Admin Panel (Vercel-ready)
├── mobile-app/       # Expo React Native Android App (Customer & Dealer)
├── automation/       # n8n daily Instagram + WAHA WhatsApp workflows & Docker Compose
├── firebase/         # firestore.rules, firestore.indexes.json, seed.mjs
└── shared/           # Single source of truth: 52 products JSON + 12 studio photos
```

---

## Razorpay TEST MODE Integration
Razorpay Checkout uses **server-verified TEST MODE** endpoints under `admin-web/api/`:
- `POST /api/create-razorpay-order` — calculates authoritative totals from Firestore and creates a `Pending` order
- `POST /api/verify-razorpay-payment` — verifies HMAC-SHA256 signature (`timingSafeEqual`) and atomically decrements stock
- `POST /api/cancel-razorpay-order` — marks unpaid orders as `Cancelled` or `Payment Failed`
- **Safe note:** Set `RAZORPAY_KEY_ID` (`rzp_test_*`) and `RAZORPAY_KEY_SECRET` **only** in server-side environment variables (Vercel / local `.env`), never in client code or GitHub. See [admin-web/DEPLOYMENT.md](admin-web/DEPLOYMENT.md).

---

## Quick Setup (100% Free Tier)

### 1. Firebase (Free Spark Plan)
1. Go to https://console.firebase.google.com → Create project `califnco-aqua`.
2. Enable **Authentication → Email/Password**.
3. Enable **Firestore Database** (Production mode, region `asia-south1`).
4. Copy `firebase/firestore.rules` into Firestore Rules and publish.
5. Register a Web App and copy its config into **both**:
   - `admin-web/.env` (from `admin-web/.env.example`)
   - `mobile-app/.env` (from `mobile-app/.env.example`)
6. Create an Admin user in Firebase Auth (e.g. `admin@califnco.com`), then add a document in Firestore at `users/<ADMIN_UID>`:
   ```json
   { "role": "admin", "name": "Califnco Admin", "email": "admin@califnco.com", "dealerStatus": "n/a" }
   ```

### 2. Run Admin Panel & Seed 52 Products
```bash
cd admin-web
npm install
npm run dev
```
1. Sign in as `admin@califnco.com`.
2. Open **Catalog (52+)** → click **Seed 52 SKUs to Firestore** (populates all 52 products in seconds!).
3. **Deploy to Vercel**:
   ```bash
   npx vercel --prod
   ```
   (Add the `VITE_*` variables from `.env` in Vercel Project Settings → Environment Variables.)

### 3. Run Mobile App (Android)
```bash
cd mobile-app
npm install
npx expo start
```
Scan the QR code with **Expo Go** on Android (or build a standalone APK via `npx eas build -p android --profile preview`).

### 4. AI Automation (n8n + Optional WAHA Bonus)
See [automation/README.md](automation/README.md) for Docker Compose, Google Sheets CSV (`sample-products-sheet.csv`), Gemini API, Hugging Face, ImgBB, Meta Graph API, and Make.com alternative guide.

---

## 2:40 Screen Recording Script (Mandatory Submission)
| Time | Show | Action |
|---|---|---|
| 0:00–0:15 | Overview | Place phone (Expo/APK), Admin Panel (Vercel), and Firestore Console side by side |
| 0:15–0:45 | Customer + UI | Log in, browse 52 products, open purifier, tap **Image Zoom**, toggle **Dark Mode** |
| 0:45–1:05 | Maps / Address | Add to cart, apply `AQUA10`, tap **Pick on Map** (OpenStreetMap pin) |
| 1:05–1:25 | Razorpay Test | Pay with Razorpay test card (TEST MODE), show server-verified Success screen |
| 1:25–1:45 | **LIVE Sync (hold ~5s)** | **Do NOT refresh!** Order appears in Admin Panel + matching Order ID in Firestore |
| 1:45–2:00 | Notifications | Show push notification + EmailJS/TextBee confirmation |
| 2:00–2:25 | Dealer Flow | Approve pending Dealer in Admin → Phone unlocks wholesale pricing live → Bulk order |
| 2:25–2:40 | AI Automation | Show n8n schedule trigger, past scheduled run, and published Instagram post |
