# Califnco Aqua — Vercel Deployment Guide (`admin-web`)

This folder deploys **both** the React + Vite Admin Panel **and** the 3 server-side Razorpay TEST MODE API endpoints as Vercel Serverless Functions.

> **Status:** Prepared for deployment — **NOT deployed yet**, and **Firestore rules have NOT been published yet**.

---

## 1. Vercel Project Settings
| Setting | Value |
|---|---|
| **Root Directory** | `admin-web` |
| **Framework Preset** | `Vite` |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Node.js Version** | `22.x` *(compatible with `firebase-admin@13.6.0` requirement `>=18`)* |

### Serverless API Routes Deployed Automatically
| Route | File | Role |
|---|---|---|
| `POST /api/create-razorpay-order` | `api/create-razorpay-order.js` | Verifies Firebase ID token, computes authoritative Firestore pricing, enforces dealer MOQ & stock, creates Razorpay TEST order, saves `Pending` order |
| `POST /api/verify-razorpay-payment` | `api/verify-razorpay-payment.js` | Verifies HMAC-SHA256 signature (`timingSafeEqual`), idempotently marks `Paid`/`Confirmed` & decrements stock inside a Firestore transaction |
| `POST /api/cancel-razorpay-order` | `api/cancel-razorpay-order.js` | Marks unpaid `Pending` orders as `Cancelled` or `Payment Failed` (never downgrades `Paid` orders) |

Helpers under `api/_lib/` are prefixed with `_` so Vercel does **not** expose them as public routes. `api/__tests__/` is excluded by `.vercelignore`.

---

## 2. Exact Environment Variables to Configure in Vercel
Go to **Vercel Dashboard → Project → Settings → Environment Variables**.

### A. Server-Side Secrets (Serverless Functions ONLY — NEVER prefix with `VITE_` or `EXPO_PUBLIC_`)
- `RAZORPAY_KEY_ID` *(must be a TEST MODE key starting with `rzp_test_`)*
- `RAZORPAY_KEY_SECRET` *(server-only secret from your Razorpay Test Mode key export)*
- `FIREBASE_PROJECT_ID` *(`califnco-mk-1`)*
- `FIREBASE_CLIENT_EMAIL` *(from Firebase Service Account JSON)*
- `FIREBASE_PRIVATE_KEY` *(from Firebase Service Account JSON — escaped `\n` and quotes are handled automatically)*
  - *Alternative:* provide `FIREBASE_SERVICE_ACCOUNT_JSON` instead of the 3 fields above.
- `ALLOWED_ORIGIN` *(optional — defaults to `*` for mobile/web testing)*

### B. Admin Web Frontend (Vite Build-Time Public Config)
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_MEASUREMENT_ID`
- `VITE_ADMIN_EMAIL` *(optional frontend login gate — true authorization is enforced by Firestore rules checking `users/<UID>.role == "admin"`)*

### C. Optional Notification Integrations (Free Tier)
- `VITE_EMAILJS_SERVICE_ID`
- `VITE_EMAILJS_TEMPLATE_ID`
- `VITE_EMAILJS_PUBLIC_KEY`
- `VITE_TEXTBEE_API_KEY`
- `VITE_TEXTBEE_DEVICE_ID`

---

## 3. Secret Protection Verification
- **Git (`.gitignore`):** Blocks `.env`, `.env.*` (keeps `.env.example`), `*serviceAccount*.json`, `*firebase-adminsdk*.json`, `*rzp-key*.csv`, `*.pem`, `*.key`, `.vercel/`, `dist/`, `node_modules/`.
- **Vercel CLI (`.vercelignore`):** Blocks `.env`, `.env.*` (keeps `.env.example`), `api/__tests__/`, service account JSONs, and Razorpay CSV exports from CLI uploads.
- **Frontend bundle (`dist/`):** Verified `0` matches for `RAZORPAY_KEY_SECRET`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_SERVICE_ACCOUNT`, or `firebase-admin`.

---

## 4. Deploy Steps (When You Are Ready)
1. **Generate Firebase Service Account key:** Firebase Console → `califnco-mk-1` → Project Settings → **Service accounts** → **Generate new private key**. Store it outside the repo (never commit).
2. **Import repo in Vercel** with Root Directory `admin-web` (or run `cd admin-web && npx vercel --prod`).
3. **Add all Environment Variables** from Section 2 (Production + Preview).
4. **Redeploy** so Vite bakes in `VITE_*` variables and Serverless Functions load `RAZORPAY_*` & `FIREBASE_*`.
5. **Update `mobile-app/.env`:** set `EXPO_PUBLIC_PAYMENT_API_BASE` to your live `https://<project>.vercel.app` URL (no trailing slash).
6. **Publish Firestore Rules:** paste `firebase/firestore.rules` into Firebase Console → Firestore Database → Rules → **Publish**, and create your composite indexes from `firebase/firestore.indexes.json`.
7. **Initialize Admin User:** create user in Firebase Auth, then create `users/<UID>` with `role: "admin"`, `dealerStatus: "n/a"`, `uid: "<UID>"`, `email: "<your admin email>"`.
8. **Seed 52 Products:** sign into your live Admin Panel → **Catalog (52+)** → click **Seed 52 SKUs to Firestore**.

---

## 5. Remaining Live Verification Tests
- [ ] Unauthenticated `POST /api/create-razorpay-order` returns `401`.
- [ ] Customer checkout creates a `Pending` / `Pending Payment` order in Firestore before payment opens.
- [ ] Razorpay TEST card payment returns `Paid` / `Confirmed`, decrements `products/{id}.stock` once, and appears live in Admin Panel without refresh.
- [ ] Replaying the same verification callback returns `alreadyProcessed: true` and does **not** decrement stock twice.
- [ ] Closing Razorpay modal calls `/api/cancel-razorpay-order` → marks order `Cancelled`, leaves stock untouched.
- [ ] Approved dealer receives wholesale pricing & MOQ check; unapproved dealer cannot get wholesale prices.
- [ ] Full [firebase/test-rules-and-integration.mjs](file:///C:/Users/varun%20dongare/.gemini/antigravity/scratch/califnco-aqua/firebase/test-rules-and-integration.mjs) passes after publishing `firestore.rules`.
