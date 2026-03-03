# LeatherCraft Commerce (React + Firebase + Razorpay)

Production-ready e-commerce starter for leather products (bags, belts, wallets, accessories) with:

- React + Vite storefront
- Firebase Auth, Firestore, Storage
- Razorpay payment integration
- Order lifecycle + status updates (customer + admin)
- Address entry with Google Maps search/autocomplete + geolocation pinning
- Role-based admin controls (custom claims)

## 1) Architecture

- `web/`: React storefront and admin UI
- `functions/`: Firebase Cloud Functions (Razorpay order + verification + webhook + order status API)
- Firestore collections:
  - `products`
  - `orders`
  - `users`

## 2) Prerequisites

- Node.js 20+
- Firebase CLI (`npm i -g firebase-tools`)
- Firebase project created
- Razorpay account + API keys + webhook secret
- Google Maps JS API key with Places + Geocoding enabled

## 3) Environment setup

### Frontend (`web/.env`)

Copy `web/.env.example` to `web/.env` and fill values:

```bash
cp web/.env.example web/.env
```

Required:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_FUNCTIONS_REGION` (default `us-central1`)
- `VITE_MAPS_API_KEY`

### Functions (`functions/.env`)

Copy `functions/.env.example` to `functions/.env`:

```bash
cp functions/.env.example functions/.env
```

Required:

- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- `APP_BASE_URL` (e.g. `https://your-domain.com`)

## 4) Install

```bash
npm install
npm --prefix web install
npm --prefix functions install
```

## 5) Firebase init and deploy

Login + select project:

```bash
firebase login
firebase use --add
```

Deploy rules/indexes/functions/hosting:

```bash
npm run deploy
```

## 6) Local development

Terminal 1 (frontend):

```bash
npm run dev
```

Terminal 2 (emulators optional):

```bash
firebase emulators:start
```

## 7) Razorpay webhook setup

Point Razorpay webhook to:

`https://<REGION>-<PROJECT_ID>.cloudfunctions.net/razorpayWebhook`

Events:

- `payment.captured`
- `payment.failed`

## 8) Admin setup

Grant admin claim once (example script is in `functions/scripts/setAdmin.js`):

```bash
node functions/scripts/setAdmin.js <UID>
```

## 9) Seed products

Import sample docs from `seed/products.json` into Firestore `products` collection.

## 10) Production hardening checklist

- Use Firebase App Check
- Set CSP + strict security headers
- Add Sentry/Crashlytics
- Add CI/CD (lint, test, deploy)
- Add invoice/tax provider integration by region
- Add inventory sync and low-stock alerts
