<div align="center">

<img src="app/public/pwa-192.png" alt="Al Dhafra app icon" width="88" />

# Al Dhafra

### Visit the farms and family shops of Liwa. Collect a stamp at each one. Come back next season.

A mobile web app that connects visitors to the small, real businesses of Al Dhafra, and gives those businesses a reason for visitors to return.

**[Open the live app →](https://tatweer-8ce97.web.app)**

[![Tatweer Hackathon](https://img.shields.io/badge/Tatweer_Hackathon-Community_track-c4432b?style=flat-square)](#why-this-exists)
[![Live](https://img.shields.io/badge/live-tatweer--8ce97.web.app-1f6b4d?style=flat-square)](https://tatweer-8ce97.web.app)
[![Arabic and English](https://img.shields.io/badge/العربية_·_English-RTL-1f6b4d?style=flat-square)](#arabic-first-not-translated-later)
[![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8?style=flat-square&logo=pwa&logoColor=white)](#run-it-locally)

[![React](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react&logoColor=61dafb)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_·_Firestore_·_Hosting-ffca28?style=flat-square&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Leaflet](https://img.shields.io/badge/Leaflet-OpenStreetMap-199900?style=flat-square&logo=leaflet&logoColor=white)](https://leafletjs.com)

<br />

<img src="docs/screenshots/app-tour.png" alt="Home, Explore, the Getting here trip planner, and the Arabic home screen" width="100%" />

</div>

<br />

## Why this exists

Every winter, thousands of people drive out to Liwa for the dunes, the farms and the Liwa Festival at Moreeb. They buy dates from a farm stall, coffee from a roadside kitchen, a woven piece from a family workshop. Then the season ends, they go home, and that shop never hears from them again.

The visitor has the opposite problem. Out on the Liwa crescent it is hard to tell which places are genuine, which are open, and how to even get there without a long drive.

Al Dhafra is our answer for the **Tatweer Hackathon, Community track**. It does three things:

1. **Helps visitors find and trust local places.** Every shop on the map has been checked by a person.
2. **Rewards them for showing up in person.** A stamp at every shop, points that turn into coffee, crafts, dates or a night at a desert camp.
3. **Gives them a reason to come back.** Points carry across the season, levels go up with each visit, and the Majlis board keeps the conversation going after the trip.

And since December 2026 there is a train to Liwa, so the app also tells people how to get here without a car.

<br />

## What it does

### For visitors

| | |
| --- | --- |
| **Explore** | 27 real places across eight Al Dhafra regions: forts, beaches, islands, hotels, and this season's events, each with a source. Verified local shops appear alongside them live. Search, filter by category, sort by what's near you, and switch between a list and a map. |
| **Getting here** | A trip planner built around the new Etihad Rail line. Pick where you're starting, where you're going, the date, how many people and whether you have a car. It compares the train, driving, the bus and a taxi side by side and recommends one. |
| **Darb** | Your stamp trail. Scan a shop's code to collect a stamp, earn points, unlock rewards, and move from Guest to Friend to Family. |
| **Majlis** | A community board for news, offers, events, questions and tips. Shops post offers, visitors ask questions, admins moderate. |

### For shops

- **Sign up in three steps.** Create an account, add the shop, ask to be verified. The location is set with *Use my current location* or by tapping a satellite map, so nobody needs to know their coordinates.
- **Name and story in Arabic, English or both.** Each visitor sees their own language when the shop has written it.
- **A real photo of the shop.** Shrunk on the phone before upload, so it needs no paid storage.
- **A live check-in code.** Once verified, the shop's phone shows a QR code that changes every 30 seconds. A full-screen counter mode keeps the screen awake, and the codes are made on the phone, so it works with no signal out in the dunes.
- **Visitor counts** on the shop dashboard, and a clear status that says when the shop is not on the map yet.

### For admins

Review verification requests and decide: verify, ask for more information, or reject. Approve edits to shops that are already live. Remove a shop from the map. Handle reports on the Majlis.

<br />

## Getting here: the Etihad Rail planner

Etihad Rail started passenger trips from Abu Dhabi to Madinat Zayed and Liwa this winter. Most visitors don't know that yet, and the ones who do don't know how to get from Dubai or the airport to the station, or from the station to a farm.

The **Travel** tab (`/getting-here`) answers that in one screen:

- **Eleven starting points**, from Abu Dhabi and both main airports to Sharjah, Ras Al Khaimah and Fujairah, or *Use my location*. The location never leaves the phone; it only picks the nearest city.
- **Six destinations** in Al Dhafra, including Moreeb Dune for the Liwa Festival.
- **Door-to-door plans**: the metro or taxi to the station, each train leg with its time and fare, and the last stretch from the station. Prices are per person, one way, with what each price covers.
- **An honest recommendation.** It says plainly when a day trip by train isn't possible, or when a station on the line hasn't opened yet (Al Mirfa, Al Dhannah and Al Sila are expected in early January 2027).
- **The festival timetable** for the Liwa Festival period, and a note on the season (winter is the time to come).
- **+100 Darb points** for arriving by train. The visitor checks in at a shop, shows today's ticket, and the shop confirms it on the visitor's phone.

Every fare, timetable and distance lives in [`app/src/data/travel.ts`](app/src/data/travel.ts) with its sources and the date it was last checked. The planning logic is in [`app/src/lib/trip.ts`](app/src/lib/trip.ts).

<br />

## Darb: stamps, points and rewards

<table>
<tr>
<td width="62%" valign="top">

A visitor scans the shop's code and the stamp lands in their Darb. Points come from four simple rules:

| Rule | Points |
| --- | ---: |
| First visit to a place | +50 |
| First stamp in one of the eight regions | +50 |
| Coming back on another day | +20 |
| Arriving by Etihad Rail | +100 |

So the very first stamp is worth 100 points, which is exactly a free Arabic coffee. Rewards are **coffee (100)**, **a craft (150)**, **Liwa dates (250)** and **a night at a desert camp (500)**.

To use a reward the visitor opens a live ticket with a ticking clock, so a screenshot is easy to spot. The shop taps *Reward given* on the visitor's phone and the points are spent.

Points last for the season they were earned in plus one month (winter points until 31 May), with a warning before they run out. Levels follow every point ever earned, so spending never drops you a level.

</td>
<td width="38%" valign="top" align="center">
<img src="docs/screenshots/darb-reward.png" alt="A Darb card at the Friend level with a live reward ticket for Arabic coffee" width="100%" />
</td>
</tr>
</table>

<br />

## Rotating QR codes, and why they matter

A printed QR code on a shop counter can be photographed and shared, and then anyone can "visit" from their sofa. That would make the stamps meaningless and cost the shops real coffee.

So the shop's code is **SHA-256 of the shop's secret and the current 30-second window**, made on the shop's phone. When a visitor scans it, the Firestore security rules recompute the hash themselves and reject anything stale. The date comes from the server's clock, not the phone's, and each visitor gets one check-in per place per day. There are no Cloud Functions involved: the rules do the checking.

The shop's secret is readable only by that shop and admins. Check-ins can't be edited or deleted after they are written.

<br />

## Arabic first, not translated later

Every screen, button, empty state and error exists in both Arabic and English, with a full right-to-left layout in Arabic. The whole app uses one typeface, **Readex Pro**, which was drawn for both scripts, so switching language doesn't change the feel of the app. Shops write their own name and story in either language or both. Confirmation emails go out in the visitor's language.

<br />

## Trust, built into the data

Every shop has one of three badges, shown wherever it appears:

| Badge | Meaning |
| --- | --- |
| **Registered** | Signed up. Not on the map yet. |
| **Verified** | An admin checked an official reference for the shop. On the map, and gets a check-in code. |
| **Al Dhafra Producer** | Verified, and grown or made in the region. |

Once a shop is verified, any change to its name, location, photo or story waits for an admin, while the shop stays live with the details that were already checked. Confirming an email address is required before a shop can ask to go live or anyone can post on the Majlis. Collecting stamps and using rewards never waits for it.

<br />

## The details

- **Installable.** A full PWA with home-screen icons, cached fonts and map tiles, and an offline notice.
- **Light and dark.** A desert look built on Sadu weaving patterns, with a night variant.
- **A small 3D desert** on Home and the Darb card: low-poly dunes, an oasis and a Liwa fort in plain WebGL, about 5 kB. It loads after the page is ready, stays still for people who prefer reduced motion, and is skipped on low-end devices.
- **Plain, local wording** throughout, written for a farm owner as much as a tourist.
- **Light on data.** No UI framework, plain CSS with design tokens. Leaflet and Firestore load only on the screens that need them, and other screens are fetched while the browser is idle.

<br />

## How it's built

```
Browser (React 19, TypeScript, Vite 8, PWA)
   │
   ├── Firebase Auth ─────── email and password, email confirmation, roles
   ├── Cloud Firestore ───── vendors, check-ins, rewards, board posts
   │      └── firestore.rules ── who can read and write what, QR hash check, server dates
   └── Firebase Hosting ──── deployed from main by GitHub Actions, preview link on every PR
```

```
app/
├─ firestore.rules   Security rules
├─ tests/            Rule tests against the Firestore emulator
├─ src/
│  ├─ pages/         Home, Explore, GettingHere, Passport (Darb), Checkin, Community, Vendor, Admin, Login
│  ├─ components/    Map, location picker, shop QR, reward ticket, rail ticket, 3D landscape, board
│  ├─ hooks/         Auth, check-ins, rewards, rail bonuses, vendor streams, theme, saved places
│  ├─ lib/           Check-in hashing, points ledger, trip planner, geo, photo resizing
│  ├─ data/          Real places and events with sources and photo credits, rail data
│  ├─ i18n/          en.json and ar.json
│  └─ styles/        Per-page CSS on top of the tokens in index.css
└─ vite.config.ts    PWA manifest, service worker and caching
```

**Firestore at a glance**

| Collection | Holds |
| --- | --- |
| `users/{uid}` | Role, plus `checkins`, `redemptions` and `rail` bonuses under it |
| `vendors/{uid}` | Public profile in Arabic and English, cover photo, trust tier, with `visits` under it |
| `vendor_photos/{uid}` | Full shop photo |
| `vendor_changes/{uid}` | Edits to a verified shop, waiting for review |
| `vendor_secrets/{uid}` | The secret the live QR codes are made from |
| `verification_requests` | The admin review queue |
| `posts`, `reports`, `post_limits` | The Majlis board and its moderation |

**Points are never stored.** The app adds them up from check-ins, rail bonuses and used rewards, and every one of those is validated by the security rules when it is written. There is no balance field to tamper with.

Roles are visitor, vendor and admin. People choose visitor or vendor at sign-up and can switch between the two in **Account**. Admin is never a choice: it is set by hand in the Firebase console, and the rules stop anyone from granting it to themselves.

<br />

## Run it locally

You need Node.js 20.19+ (or 22.12+) and a Firebase project with **Email/Password** sign-in and a **Firestore** database turned on.

```bash
git clone https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA.git
cd Tatweer_Community_DiamondAAA/app
npm install
cp .env.example .env.local   # paste your Firebase web config here
npm run dev
```

To try it on a phone, run `npm run dev -- --host` and open the **Network** address Vite prints, on the same Wi-Fi.

To make yourself an admin, sign up in the app, then open `users/<your uid>` in the Firebase console and set `role` to `admin`.

| Command (from `app/`) | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Type-check and build |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run test:rules` | Run the security rule tests in the Firestore emulator (needs Java) |

## Deploy

Every push to `main` builds the app and publishes it to Firebase Hosting through [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Every pull request gets its own preview link through [`preview.yml`](.github/workflows/preview.yml).

The workflow publishes the website only. When `firestore.rules` changes, publish the rules too:

```bash
npx firebase-tools deploy --only hosting,firestore:rules --project <your-project-id>
```

The one-time setup (service account key, repository variables, first admin) is written out step by step in [`app/FIREBASE_SETUP.md`](app/FIREBASE_SETUP.md). Every screen, flow and rule is documented in [`docs/app-documentation.md`](docs/app-documentation.md).

<br />

## What's next

What we would build after the hackathon, in order:

- [ ] **Publish the security rules from the same workflow as the site**, so the two can never drift apart.
- [ ] **Add Al Mirfa, Al Dhannah and Al Sila trains** to the planner as soon as those stations open and the timetable is published.
- [ ] **Onboard the first wave of real shops** from our outreach list of farms, kitchens and craft workshops in Liwa and Madinat Zayed.
- [ ] **A clearer picture for shops**: which visitors came back, from which region, and how many came by train.
- [ ] **A reminder before points expire**, sent as a notification instead of only shown in the app.

<br />

## Team

Built for the Tatweer Hackathon, Community track, by

- [@AhmedQw1](https://github.com/AhmedQw1)
- [@loneOnion](https://github.com/loneOnion)
- [@AmmarSaaed2](https://github.com/AmmarSaaed2)

<div align="center">
<br />
<sub>Made for the people of Al Dhafra and everyone who drives out to see them.</sub>
</div>
