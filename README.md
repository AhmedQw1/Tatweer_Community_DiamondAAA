<div align="center">

# Al Dhafra

**Discover verified local vendors in Liwa and Al Dhafra, check in, earn rewards, and stay connected after the season.**

[![Tatweer Hackathon](https://img.shields.io/badge/Tatweer_Hackathon-Ed._2_·_Community-c4432b?style=flat-square)](#about)
[![Status](https://img.shields.io/badge/status-prototype-d49a3a?style=flat-square)](#status)
[![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8?style=flat-square&logo=pwa&logoColor=white)](#getting-started)
[![Languages](https://img.shields.io/badge/EN_|_AR-RTL_ready-1f6b4d?style=flat-square)](#features)

[![React](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_·_Firestore-ffca28?style=flat-square&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Leaflet](https://img.shields.io/badge/Leaflet-OpenStreetMap-199900?style=flat-square&logo=leaflet&logoColor=white)](https://leafletjs.com)

</div>

## About

Visitors come to Al Dhafra for a season and leave. The people who make the region worth visiting, such as date farms, weaving studios, camps and cafés, rarely see them again, and visitors have no easy way to tell who is genuine.

Al Dhafra is a mobile-first web app that fixes both sides:

- **Visitors** browse a map of local places, see a trust badge on every vendor, and collect passport stamps and points as they visit.
- **Vendors** register in three steps, get reviewed by an admin, and appear on the map with a verified badge.
- **Admins** review requests and decide: verify, ask for more information, or reject.

Built for **Tatweer Hackathon Edition 2, Track 2: Community**.

## Features

- **Trust tiers.** Registered, Verified, and Al Dhafra Producer (verified and made in the region), shown as a badge on every listing.
- **Explore.** Search, category and region filters, "near me" sorting, list and map views side by side on desktop, and a details sheet you can swipe away on phones.
- **Saved places.** Heart any place and filter to your saved list. Stored on the device.
- **Passport.** Eight region stamps, three levels (Wanderer, Explorer, Ambassador) and rewards.
- **Vendor flow.** A three-step sign-up with live status updates, and an admin queue with reasons for every decision.
- **Arabic and English.** Full RTL layout, with one typeface (Readex Pro) designed for both scripts.
- **Installable and offline-aware.** Works as a PWA, caches fonts and visited map tiles, and shows an offline notice.
- **Light and dark themes.** A desert "Dunes and Sadu" look, with a dark night variant.

## Status

| Area | State |
| --- | --- |
| Sign-up, sign-in, roles | Working (Firebase Auth) |
| Vendor registration and admin verification | Working, real-time (Firestore) |
| Explore, map, saved places | Working, using **42 sample places** |
| Passport and rewards | **Preview only.** Check-in is not connected yet |
| QR check-in, points ledger | Planned |
| Deployment | Not deployed yet |

## Getting started

You need Node.js 20.19 or newer (or 22.12+) and a Firebase project.

**1. Create the Firebase project**

1. In the [Firebase console](https://console.firebase.google.com), add a project and register a **Web app**.
2. Enable **Authentication → Email/Password**.
3. Create a **Firestore** database.

**2. Run the app**

```bash
git clone https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA.git
cd Tatweer_Community_DiamondAAA/app
npm install
cp .env.example .env.local   # then paste your Firebase web config into it
npm run dev
```

To open it on your phone, run `npm run dev -- --host` and visit the **Network** address that Vite prints. Both devices must be on the same Wi-Fi.

**3. Make yourself an admin**

Sign up in the app, then in the Firebase console open `users/<your uid>` and set `role` to `admin`. Admins are assigned manually on purpose.

### Scripts

Run these from `app/`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |

## How it is built

```
app/
├─ src/
│  ├─ pages/        Home, Explore, Passport, Login, Vendor, Admin (all but Home are lazy-loaded)
│  ├─ components/   Layout, PlacesMap, PlaceSheet, Art (illustrations), Icon, ...
│  ├─ hooks/        Auth, theme, install prompt, saved places, vendor and request streams
│  ├─ lib/          Firebase setup, geo and formatting helpers
│  ├─ data/         Sample places, categories and regions
│  ├─ i18n/         en.json and ar.json
│  └─ styles/       Per-page CSS (global design tokens live in index.css)
└─ vite.config.ts   PWA manifest, service worker and caching rules
```

- **Plain CSS with design tokens** instead of a UI framework, so the bundle stays small.
- **Code splitting.** Leaflet and Firestore load only when needed, and other screens are prefetched when the browser is idle.
- **Firestore collections:** `users/{uid}` (role), `vendors/{uid}` (profile and `verification_tier`), `verification_requests` (review queue).

## Roadmap

- [ ] Load listings from Firestore instead of sample data
- [ ] Commit Firestore security rules to the repo
- [ ] Rotating QR codes, check-in scanning and a points ledger (needs Cloud Functions)
- [ ] Real photos for places
- [ ] Deploy to Firebase Hosting

## Author

Built with **Claude AI Sonnet 5.5**.

- [@AhmedQw1](https://github.com/AhmedQw1)
- [@loneOnion](https://github.com/loneOnion)

