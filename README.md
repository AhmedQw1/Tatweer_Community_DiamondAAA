<div align="center">

# Al Dhafra

**Discover verified local vendors in Liwa and Al Dhafra, check in, earn rewards, and stay connected after the season.**

[![Tatweer Hackathon](https://img.shields.io/badge/Tatweer_Hackathon-Ed._2_·_Community-c4432b?style=flat-square)](#about)
[![Live](https://img.shields.io/badge/live-tatweer--8ce97.web.app-1f6b4d?style=flat-square)](https://tatweer-8ce97.web.app/)
[![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8?style=flat-square&logo=pwa&logoColor=white)](#getting-started)
[![Languages](https://img.shields.io/badge/EN_|_AR-RTL_ready-1f6b4d?style=flat-square)](#features)

[![React](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_·_Firestore-ffca28?style=flat-square&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Leaflet](https://img.shields.io/badge/Leaflet-OpenStreetMap-199900?style=flat-square&logo=leaflet&logoColor=white)](https://leafletjs.com)

**Try it live: [tatweer-8ce97.web.app](https://tatweer-8ce97.web.app/)** (works best on a phone; install it to your home screen)

</div>

## About

Visitors come to Al Dhafra for a season and leave. The people who make the region worth visiting, such as date farms, weaving studios, camps and cafés, rarely see them again, and visitors have no easy way to tell who is genuine.

Al Dhafra is a mobile-first web app that fixes both sides:

- **Visitors** browse a map of local places, see a trust badge on every vendor, and collect stamps in their Darb (their stamp trail) and points as they visit.
- **Vendors** register in three steps, get reviewed by an admin, and appear on the map with a verified badge.
- **Admins** review requests and decide: verify, ask for more information, or reject. They can also remove a shop from the map and moderate the Majlis, the community board.

Built for **Tatweer Hackathon Edition 2, Track 2: Community**.

Full documentation of every screen, flow, data model and rule: [docs/app-documentation.md](docs/app-documentation.md).

## Features

- **Trust tiers.** Registered, Verified, and Made in Al Dhafra (verified, and grown or made in the region), shown as a badge on every listing.
- **Explore.** Search, category and region filters, "near me" sorting, list and map views side by side on desktop, and a details sheet you can swipe away on phones.
- **Saved places.** Heart any place and filter to your saved list. Stored on the device.
- **Live QR check-in.** Every verified shop shows a QR code on the vendor's phone that changes every 30 seconds, so a photo of it soon stops working. A full-screen counter mode keeps the screen awake, and codes are made on the phone, so it works with no signal. Visitors scan it to collect a stamp and points: +50 for a new place, +50 more for a new region, +20 for a return visit on another day, and +100 for arriving by Etihad Rail. One check-in per place per day, using the server's clock. The first stamp is worth a free Arabic coffee.
- **Changes are re-checked.** Once a shop is verified, edits to its name, location, photo or story wait for an admin. The shop stays live with its checked details until then.
- **Real photos.** Vendors add a photo of their shop (shrunk on the phone, no paid storage needed). Public places use credited, Creative Commons photos from Wikimedia Commons.
- **Email confirmation.** New accounts get a confirmation email in their language. Confirming is needed to post on the Majlis and for a shop to ask to go live; collecting stamps and using rewards never waits for it.
- **Darb (the stamp trail).** Eight region stamps, three levels (Guest, Friend, Family), and four rewards (coffee, crafts, Liwa dates, a desert camp night) that are used in the shop. Points last for the season they were earned in plus a month, with a warning before they run out: the visitor shows a reward ticket (with a ticking clock) and the vendor confirms it on the visitor's phone, which spends the points.
- **Vendor flow.** Create an account, add the shop (set the location with "Use my current location" or by tapping a satellite map), and request verification. A clear status shows the vendor they are not on the map until they are verified. Vendors see their visitor counts.
- **Getting here (Etihad Rail trip planner).** At `/getting-here`, visitors pick their city (or share their location, which never leaves the phone), a destination in Al Dhafra, a date, the group size and whether they have a car. The app compares the train, driving, the bus and a taxi with prices and door-to-door times, recommends one, shows the day's trains (including the Liwa Festival timetable) and says plainly when a day trip by train isn't possible or a station hasn't opened yet. It also flags the season (winter is the time to visit). Data and sources are in [`app/src/data/travel.ts`](app/src/data/travel.ts); the logic is in [`app/src/lib/trip.ts`](app/src/lib/trip.ts).
- **Majlis (community board).** News, offers, events, questions and tips, with reporting and admin moderation.
- **Arabic and English.** Full RTL layout, with one typeface (Readex Pro) designed for both scripts. Vendors give their name and story in either language or both, and each visitor sees their own language when it's there.
- **Installable and offline-aware.** Works as a PWA, caches fonts and visited map tiles, and shows an offline notice.
- **Plain, local wording.** All copy follows [the voice guide](docs/voice-guide.md).
- **Light and dark themes.** A desert "Dunes and Sadu" look, with a dark night variant.
- **Light 3D touches.** A low-poly 3D desert with an oasis and a Liwa fort on Home and the Darb card (plain WebGL, about 5 kB, loaded after the page is ready, still with reduced motion, and skipped on low-end devices), coin-like stamps, and a tilting reward ticket with a moving foil shine.

## Status

| Area | State |
| --- | --- |
| Deployment | **Live** at [tatweer-8ce97.web.app](https://tatweer-8ce97.web.app/) (Firebase Hosting, deployed automatically from `main` by GitHub Actions) |
| Sign-up, sign-in, roles | Working (Firebase Auth) |
| Vendor registration and admin verification | Working, real-time (Firestore) |
| Explore and map | Working. Shows verified vendors live from Firestore, plus public heritage and nature spots |
| QR check-in, stamps and points | **Working.** Live code that changes every 30 seconds, checked by the security rules (SHA-256 of the shop's secret and the time, server date, one per place per day) |
| Changes to verified shops | Working: reviewed by an admin before they go live |
| Email confirmation | Working: needed to post and to ask to go live |
| Rewards | Working: live reward pass shown to the vendor, points spent when the vendor confirms |
| Events ("Happening soon") | Real Al Dhafra events this season, with sources; ended ones hide themselves |
| Community board | Working, with reporting and moderation |
| Security rules | In [`app/firestore.rules`](app/firestore.rules), with automated tests (`npm run test:rules`) |

## Roles

Everyone picks one of two account types when they sign up. Admin is never a choice.

| Role | How you get it | What you can do |
| --- | --- | --- |
| **Visitor** | Choose "Visitor" at sign-up | Explore, check in by scanning shop QR codes, collect stamps and points, use rewards, post on the board |
| **Vendor** | Choose "Vendor" at sign-up, or open `/vendor` | Add a shop, request verification, get a check-in QR code once verified, see visitor counts, post offers |
| **Admin** | Set by hand in the Firebase console (`users/<uid>`, `role` = `admin`) | Verify or reject vendors, remove a shop from the map, moderate the board |

Picked the wrong type? In **Account**, switch between visitor and vendor. The security rules allow only that switch: nobody can make themselves an admin, and a vendor who already has a shop listing can't switch away (an admin can change it).

Vendors have three trust levels: **Registered** (signed up, not on the map yet), **Verified** (an admin checked one official reference) and **Al Dhafra Producer** (verified and made in the region). Only verified shops appear on the map and get a QR code.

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
| `npm run test:rules` | Test the Firestore security rules in the emulator (needs Java) |

## How it is built

```
app/
├─ firestore.rules  Security rules (publish in the Firebase console when they change)
├─ tests/          Security rule tests (npm run test:rules)
├─ src/
│  ├─ pages/        Home, Explore, Passport, Checkin, Community, Login, Vendor, Admin (all but Home are lazy-loaded)
│  ├─ components/   Layout, PlacesMap, LocationPicker, ShopQr, RewardTicket, community/, Art, Icon, ...
│  ├─ hooks/        Auth, check-ins, rewards, vendor and request streams, board, theme, saved places
│  ├─ lib/          Firebase setup, check-in, community, vendors, geo and formatting helpers
│  ├─ data/         Real public places and events with sources and photo credits, categories, regions
│  ├─ i18n/         en.json and ar.json
│  └─ styles/       Per-page CSS (global design tokens live in index.css)
└─ vite.config.ts   PWA manifest, service worker and caching rules
```

- **Plain CSS with design tokens** instead of a UI framework, so the bundle stays small.
- **Code splitting.** Leaflet and Firestore load only when needed, and other screens are prefetched when the browser is idle.
- **Firestore collections:** `users/{uid}` (role) with `checkins` and `redemptions` under it, `vendors/{uid}` (profile in English and Arabic, small cover photo and `verification_tier`) with `visits`, `vendor_photos/{uid}` (full shop photo), `vendor_changes/{uid}` (edits to a verified shop waiting for review), `vendor_secrets/{uid}` (the secret the live QR codes are made from), `verification_requests` (review queue), and `posts`, `reports`, `post_limits` for the board.
- **Points are never stored.** They are added up from check-ins, and each check-in is validated by the security rules.

## Roadmap

- [x] Load listings from Firestore instead of sample data
- [x] Commit Firestore security rules to the repo, with tests
- [x] QR check-in, stamps and points
- [x] Deploy to Firebase Hosting
- [x] Rewards that can be used at the shop
- [x] Vendors set their location on a map, and can fix a wrong account type
- [x] Rotating QR codes, so a photo of a shop's code stops working (checked by the security rules, no Cloud Functions needed)
- [x] Re-check a verified shop when its name or details change
- [x] Vendor names and stories in both Arabic and English
- [x] Email verification at sign-up
- [x] Real photos for places (vendor photos, and licensed photos of public places)

## Author

Built with **Claude AI Sonnet 5.5**.

- [@AhmedQw1](https://github.com/AhmedQw1)
- [@loneOnion](https://github.com/loneOnion)
- [@AmmarSaaed2](https://github.com/AmmarSaaed2)


