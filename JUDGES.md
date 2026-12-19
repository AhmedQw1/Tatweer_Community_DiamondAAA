# Barza | برزة — proof for the judges

Tatweer Hackathon, Track 2: Community. This one file collects everything you need to check our work: what runs, how it works, how to run it, what is new, and which parts use real data.

| | |
| --- | --- |
| **Live app** | [tatweer-8ce97.web.app](https://tatweer-8ce97.web.app) (open it on a phone; it installs to the home screen) |
| **Submission page** | [tatweer-8ce97.web.app/submission](https://tatweer-8ce97.web.app/submission) (demo video with English captions, the 8-slide deck, all links) |
| **Demo video** | [barza-demo.mp4](https://tatweer-8ce97.web.app/media/barza-demo.mp4), also in this repo at [`app/public/media/barza-demo.mp4`](app/public/media/barza-demo.mp4) |
| **Slide deck (PDF)** | [barza-deck.pdf](https://tatweer-8ce97.web.app/media/barza-deck.pdf), also at [`app/public/media/barza-deck.pdf`](app/public/media/barza-deck.pdf) |
| **User survey** | [Proof: what real users told us](README.md#proof-what-real-users-told-us): our anonymous Liwa visitor survey (30 answers, 18 and 19 Dec 2026) and the feature each finding relates to. |
| **Source** | This repository. Every push to `main` deploys the live app through [`deploy.yml`](.github/workflows/deploy.yml). |

### At a glance: what the organisers asked for, and where it is

| Asked for | Our answer |
| --- | --- |
| **Hardware** | **Not applicable.** Barza is software only (a web app on Firebase). The proof is the live app, the demo video and the screenshots in [section 1](#1-working-mvp). |
| **How it works** (data flow and structure) | Four diagrams in [section 2](#2-how-it-works): data flow, one check-in step by step, the Firestore data structure, and the trip planner. |
| **Technical notes** (how the code works, how to run it) | [Section 3](#3-technical-notes). Three commands run the lint, the build and 93 security-rule tests, with no Firebase account needed. |
| **Novelty** (what is new, where to see it) | [Section 4](#4-novelty): each point links to the exact lines of code. The main one is a QR code that changes every 30 seconds and is checked by the database rules themselves, with no server. |
| **What is real** (live vs sample or simulated) | [Section 5](#5-what-is-real-and-what-is-not). The app and database are live. Places and events are real, with sources. Train fares come from public sources, not a live feed. **No shop is verified yet**, so the stamp loop is proven by tests, not by a live shop. |
| **Partnership** | **None claimed.** We have no signed or confirmed collaboration. |

**Contents:** [1. Working MVP](#1-working-mvp) · [2. How it works](#2-how-it-works) · [3. Technical notes](#3-technical-notes) · [4. Novelty](#4-novelty) · [5. What is real and what is not](#5-what-is-real-and-what-is-not) · [6. Use of AI tools](#6-use-of-ai-tools)

<br />

## 1. Working MVP

**Hardware: not applicable.** Barza is a web app (a PWA). Everything we built runs in the browser and on Firebase, so the proof is the live app, the video and the screenshots below.

### What you can try without an account

1. Open the [live app](https://tatweer-8ce97.web.app) on a phone. Tap the globe in the top bar to switch to Arabic; the layout flips right to left.
2. **Explore:** the list and the map of public places in Al Dhafra, with a source link on each one. Tap *Near me* to sort by distance.
3. **Getting here** (the Etihad Rail card on Home, or [`/getting-here`](https://tatweer-8ce97.web.app/getting-here)): pick *Dubai* and *Liwa* to see the train compared with driving, the bus and a taxi.
4. **Majlis:** read the community board.

### What you can try with an account

5. Tap **Continue with Google** (or sign up with email), then open **Darb** to see the stamp card, levels and rewards.
6. Sign up with *I run a shop* to walk through the three-step shop sign-up (details, location on a satellite map, photo, request to be verified).

> **Please note:** at the time of writing **no shop is verified on the live app**, so there is no live shop QR to scan. A shop only goes on the map after an admin checks it, and admin is set by hand (see [section 5](#5-what-is-real-and-what-is-not)). The check-in, points and reward rules are proven by the automated tests in [section 3](#3-technical-notes), which run the real security rules against the Firestore emulator.

### Screenshots in this repository

| | |
| --- | --- |
| <img src="docs/screenshots/phones.png" alt="Five phone screens: Home with a 3D desert scene, Explore, the Getting here planner, the Majlis board in Arabic, and the Arabic Home screen at night" width="100%" /> | Five phone screens: Home, Explore, Getting here, the Majlis in Arabic, and Home in Arabic at night. |
| <img src="docs/screenshots/darb-reward.png" alt="A Darb card at the Friend level with a live reward ticket for Arabic coffee" width="280" /> | The Darb stamp card with a live reward ticket. The clock on the ticket ticks, so a screenshot is easy to spot. |
| <img src="docs/screenshots/trip-plan.png" alt="The Getting here planner showing Dubai to Liwa Oasis by Etihad Rail: metro to Al Yalayis, two train legs with times and fares, and a taxi for the last stretch" width="280" /> | The trip planner, Dubai to Liwa, taken from the live app on 19 December 2026. |
| <img src="docs/screenshots/desktop-light.png" alt="The Barza home page on a desktop screen" width="100%" /> | The desktop home page (a dark version is in [`docs/screenshots/desktop-dark.png`](docs/screenshots/desktop-dark.png)). |

<br />

## 2. How it works

### Data flow

There is no server code of our own and no Cloud Functions. The browser talks straight to Firebase, and the Firestore security rules in [`app/firestore.rules`](app/firestore.rules) are the only gatekeeper: they decide who may write what, check every check-in, and read the date from the server's clock.

```mermaid
flowchart LR
  subgraph Visitor phone
    V[Barza PWA]
    P["Trip planner<br/>lib/trip.ts + data/travel.ts<br/>runs fully on the phone"]
    L["Points ledger<br/>lib/rewards.ts<br/>adds up points, never stores them"]
  end
  subgraph Shop phone
    S["Shop dashboard<br/>components/ShopQr.tsx"]
    Q["New QR every 30 s<br/>SHA-256 of secret + window"]
  end
  subgraph Firebase
    A[Firebase Auth<br/>Google or email]
    R{{"firestore.rules<br/>roles, QR hash check,<br/>server date, one per day"}}
    D[(Cloud Firestore)]
    H[Firebase Hosting<br/>deployed by GitHub Actions]
  end

  H -->|serves the app| V
  H -->|Date header, to correct a wrong phone clock| S
  V -->|sign in| A
  S -->|reads its own secret once| D
  S --> Q
  Q -->|visitor scans the QR| V
  V -->|"check-in + visit, one batch"| R
  R -->|"accepted only if the hash matches<br/>and the day is today by server time"| D
  D -->|check-ins, rail bonuses, used rewards| L
  V --> P
```

### A check-in, step by step

```mermaid
sequenceDiagram
  participant Shop as Shop phone
  participant Visitor as Visitor phone
  participant Rules as firestore.rules
  participant DB as Firestore

  Shop->>Shop: w = floor(now / 30 s)
  Shop->>Shop: code = SHA-256(secret + ":" + w)
  Shop-->>Visitor: QR with /checkin?v=shopId&c=code
  Visitor->>Rules: batch: users/uid/checkins/shopId_day + vendors/shopId/visits/uid_day
  Rules->>DB: read vendor tier and vendor_secrets/shopId
  Rules->>Rules: recompute hash for windows w-2, w-1, w, w+1 from request.time
  Rules->>Rules: day == UAE day from server clock, one doc per shop per day
  Rules-->>Visitor: accepted, or permission-denied
  Visitor->>Visitor: ledger() adds +50 new place, +50 new area, +20 return visit
```

### Data structure

```mermaid
erDiagram
  USERS ||--o{ CHECKINS : "has"
  USERS ||--o{ REDEMPTIONS : "spends"
  USERS ||--o{ RAIL : "earns"
  USERS ||--o| VENDORS : "owns (vendor role)"
  VENDORS ||--o{ VISITS : "counts"
  VENDORS ||--|| VENDOR_SECRETS : "QR secret"
  VENDORS ||--o| VENDOR_PHOTOS : "full photo"
  VENDORS ||--o| VENDOR_CHANGES : "edits waiting for admin"
  VENDORS ||--o{ VERIFICATION_REQUESTS : "asks"
  USERS ||--o{ POSTS : "writes"
  POSTS ||--o{ REPORTS : "flagged by"

  USERS {
    string role "visitor, vendor or admin (admin set by hand)"
    string display_name
    string lang
  }
  CHECKINS {
    string id "shopId_day"
    string vendorId
    string vendorName
    int day "UAE day number, from server clock"
    string code "64-char SHA-256 hex"
    timestamp createdAt
  }
  RAIL {
    string id "day"
    string vendorId "must have a check-in today"
    int day
  }
  REDEMPTIONS {
    string reward "coffee, craft, dates or stay"
    int cost "100, 150, 250 or 500"
  }
  VENDORS {
    string name
    string name_ar
    string story
    string story_ar
    string verification_tier "registered, verified or producer"
    number lat
    number lng
    string thumb "small webp or jpeg, under 40 KB"
  }
  VENDOR_SECRETS {
    string code "random, 20 chars, only owner and admin can read"
  }
  VISITS {
    string visitor
    int day
  }
  POSTS {
    string type "update, offer, event, question or tip"
    string body "3 to 500 chars"
    bool hidden
    bool pinned
    bool official
  }
```

There is **no points field anywhere.** Points are worked out on the phone by `ledger()` in [`app/src/lib/rewards.ts`](app/src/lib/rewards.ts) from the check-ins, rail bonuses and used rewards, each of which the rules checked when it was written and none of which can be edited or deleted.

### Liwa train planner

```mermaid
flowchart TD
  I["Input: start point, destination, date,<br/>people, car or not, one way / day trip / stay"] --> T[plan in lib/trip.ts]
  D1["data/travel.ts<br/>stations with opening dates, timetable,<br/>fares, bus lines, taxi and fuel rates,<br/>sources checked 15 Dec 2026"] --> T
  T --> O1[Train: metro or taxi to the station,<br/>each train leg, last stretch]
  T --> O2[Drive: road km and fuel]
  T --> O3[Bus: X60 / X62 lines]
  T --> O4[Taxi all the way]
  O1 & O2 & O3 & O4 --> K["rank: fastest, cheapest,<br/>one 'recommended' with the reason"]
  K --> U["Shown with a 'check before you go' label<br/>wherever a value comes from one source"]
```

The planner is pure functions with no network calls, so it keeps working when the signal drops on the way to Liwa. *Use my location* only picks the nearest starting city; the location never leaves the phone ([`nearestOrigin`](app/src/lib/trip.ts#L98)).

<br />

## 3. Technical notes

### Stack

React 19, TypeScript, Vite 8 and `vite-plugin-pwa` in the browser. Firebase Auth, Cloud Firestore and Firebase Hosting behind it. Leaflet for the map, `html5-qrcode` to scan, `qrcode` to draw the shop's code, i18next for Arabic and English. The 3D scenes are plain WebGL with no 3D library ([`app/src/lib/desertScene.ts`](app/src/lib/desertScene.ts)).

### Where things are

| Folder | What is in it |
| --- | --- |
| [`app/firestore.rules`](app/firestore.rules) | All access control and anti-cheat checks |
| [`app/tests/rules.test.mjs`](app/tests/rules.test.mjs) | 93 tests of those rules against the Firestore emulator |
| [`app/src/lib/`](app/src/lib) | Logic with no UI: check-in hashing, points ledger, trip planner, 3D scene, geo, photo resizing |
| [`app/src/data/`](app/src/data) | Public places and events with sources, rail and travel data with sources |
| [`app/src/pages/`](app/src/pages) | One file per screen |
| [`app/src/i18n/`](app/src/i18n) | `en.json` and `ar.json` |
| [`docs/app-documentation.md`](docs/app-documentation.md) | Every screen, flow and rule, written out |

### Run it

You need Node.js 20.19+ or 22.12+.

**The rule tests need no Firebase account.** They start a local Firestore emulator under a demo project id. They need Java 21 or newer.

```bash
git clone https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA.git
cd Tatweer_Community_DiamondAAA/app
npm install
npm run test:rules   # 93 passed, 0 failed
npm run lint         # ESLint
npm run build        # type-check and production build
```

We ran all three on 19 December 2026 on a clean clone of `main`: the build and lint passed, and the rule tests printed `93 passed, 0 failed`. The tests cover, among others: a wrong code, the raw secret from an old printed QR, a code from a few minutes ago (a shared photo), a code from the future, a guessed secret, a wrong day, a fake shop name, an extra `points` field, a second check-in the same day, a deleted check-in, a vendor checking in at their own shop, a rail bonus without a check-in, a reward at the wrong price, and a user trying to make themselves admin. Look for `ok` and `FAIL` lines in the output.

**To run the app itself** you need your own Firebase project with Google and Email/Password sign-in and Firestore turned on:

```bash
cp .env.example .env.local   # paste your Firebase web config
npm run dev                  # add -- --host to open it from a phone on the same Wi-Fi
```

Or point it at the local emulators by setting `VITE_USE_EMULATORS=true` in `.env.local` and running `npx firebase-tools emulators:start`. The full one-time setup (service account for deploys, Google sign-in, the first admin) is in [`app/FIREBASE_SETUP.md`](app/FIREBASE_SETUP.md).

### History

The repository has about 90 commits over 9 working days, from 6 to 19 December 2026, mostly merged through pull requests with a preview link on each ([`preview.yml`](.github/workflows/preview.yml)). The README's [Changes since Milestone 3](README.md#changes-since-milestone-3) lists what changed after 16 December, with a link to each pull request.

<br />

## 4. Novelty

| What is new | Why it matters | Where to see it |
| --- | --- | --- |
| **A rotating QR that is checked by the database rules themselves.** The shop's phone shows SHA-256(secret + 30-second window). The Firestore rules recompute the same hash from the server clock with `hashing.sha256`, so there is no backend to run or pay for. | A photo of the code stops working after about a minute, and the secret never appears in the QR. It also works with no signal on the shop's side: the code is made on the phone. | [`app/firestore.rules` L130-L165](app/firestore.rules#L130-L165), [`app/src/lib/checkin.ts` L19-L45](app/src/lib/checkin.ts#L19-L45), tests in [`app/tests/rules.test.mjs` L60-L105](app/tests/rules.test.mjs#L60-L105) |
| **The date comes from the server clock, and the phone clock is corrected.** The rules compute the UAE day from `request.time`. The shop phone reads the `Date` header of our own site to correct a phone clock that is a few minutes off. | Changing the phone's date does not give extra stamps, and a shop with a wrong clock still shows codes that are accepted. | [`uaeDay()` in the rules, L120-L123](app/firestore.rules#L120-L123), [`clockOffset()`](app/src/lib/checkin.ts#L35) |
| **Points are never stored.** A balance is worked out from write-once records that the rules have already checked. Levels count every point ever earned, the balance counts what is left, and points expire one month after the season. | There is no balance field anyone can tamper with. | [`ledger()` in `app/src/lib/rewards.ts`](app/src/lib/rewards.ts#L65), redemption prices fixed in [the rules, L84-L100](app/firestore.rules#L84-L100) |
| **A trip planner for the new Etihad Rail line to Liwa,** door to door from 11 starting points, comparing train, car, bus and taxi for the whole group, and saying plainly when a day trip by train is not possible or a station has not opened. Arriving by train earns +100 points. | Most visitors don't yet know the passenger train reaches Liwa, or how to get from the station to a farm. | [`app/src/lib/trip.ts`](app/src/lib/trip.ts) (`plan`, `bestDayTrip`, `rank`), [`app/src/data/travel.ts`](app/src/data/travel.ts), rail bonus rule [L102-L117](app/firestore.rules#L102-L117) |
| **Trust levels a shop cannot raise itself.** Registered, Verified, Made in Al Dhafra. Only an admin changes the tier. Once verified, every edit to the name, place, photo or story waits in `vendor_changes` while the checked details stay live. | Visitors can trust what is on the map. | [`match /vendors` and `match /vendor_changes` in the rules](app/firestore.rules#L167-L257) |
| **Built for Arabic first.** Every screen exists in Arabic and English with a full right-to-left layout, and shops write their name and story in either or both. | The shop owners in Liwa we are building for work in Arabic. | [`app/src/i18n/ar.json`](app/src/i18n/ar.json), [`app/src/i18n/en.json`](app/src/i18n/en.json) |
| **Free to run.** Shop photos are shrunk on the phone and stored in Firestore under 300 KB instead of paid Cloud Storage. The 3D scenes are hand-written WebGL with no model files, and skip low-end phones. | A community project can stay on Firebase's free plan. | [`app/src/lib/photo.ts`](app/src/lib/photo.ts), [`app/src/lib/desertScene.ts`](app/src/lib/desertScene.ts), [`app/src/components/Landscape3D.tsx`](app/src/components/Landscape3D.tsx) |

<br />

## 5. What is real and what is not

| Part | Status |
| --- | --- |
| The app, sign-in, database and security rules | **Live.** Deployed at [tatweer-8ce97.web.app](https://tatweer-8ce97.web.app) from `main`. Accounts, shop sign-ups, check-ins, rewards and Majlis posts are real records in our Firestore. |
| Public places and events in Explore (forts, beaches, islands, hotels, this season's festivals) | **Real places, entered by hand.** Each has a source link, and coordinates from OpenStreetMap or the photo's GPS tag ([`app/src/data/places.ts`](app/src/data/places.ts)). Photos are from Wikimedia Commons, credited in the app. Events disappear after their end date. |
| Local shops (food and crafts) | **None verified yet.** We did not invent any businesses: shops only appear once a real shop signs up and an admin verifies it. Until then Explore says *"No local shops are verified yet. Everything listed is a real public place, hotel or event, with its source."* |
| Check-ins, points and rewards | **Built and tested, not yet used with a real shop.** The flow works end to end in the emulator tests. On the live app it needs a verified shop, and there is none yet (see above). |
| Etihad Rail stations, timetable and fares | **Taken from public sources, not from a live feed.** Checked on 15 December 2026 against Etihad Rail, The National, Khaleej Times, Gulf News and others, all listed in `SOURCES` at the bottom of [`app/src/data/travel.ts`](app/src/data/travel.ts#L200). Fares are "from" prices. Values from a single source, and our own estimates (bus times, taxi and last-mile costs), are labelled *check before you go* in the app, and the page always tells people to confirm on etihadrail.ae. |
| Road distances and drive times | **Estimated** from straight-line distance times a road factor and an average speed ([`roadKm` in `trip.ts`](app/src/lib/trip.ts#L111)). |
| Majlis posts | **Real posts on the live database**, written by our team and the people who tested the app. There is no seeded or generated content. |
| Rewards (coffee, craft, dates, desert camp night) | **Not yet backed by a shop.** The point prices are fixed in the code and rules. No shop has agreed to give these rewards yet. |
| Visitor survey | **Real answers, small sample.** 30 anonymous responses on 18 and 19 December 2026, mostly aged 18 to 24 and living in Abu Dhabi city. Results in [the README](README.md#proof-what-real-users-told-us). |
| Partnerships | **None.** We have no signed or confirmed collaboration with any business or organisation, and we do not claim one. |

**Known limits, stated plainly:**

- The rail bonus and a used reward are confirmed by the shop tapping a button **on the visitor's phone**, after looking at the ticket. The rules make sure the bonus is once a day, only at a shop where the visitor checked in today, and that a reward costs the right number of points. The rules do not prove which person tapped the button, and the check that a visitor has enough points to spend happens in the app, not in the rules.
- Admin is set by hand in the Firebase console, so a judge cannot verify a shop on the live app without us.
- The CI workflow publishes the website only. The security rules are published by hand with `firebase deploy --only firestore:rules`.
- Only the security rules have automated tests. The trip planner and points ledger are pure functions that could be unit-tested, but are not yet.

<br />

## 6. Use of AI tools

As declared in our submission form, we built Barza with the help of **GitHub Copilot** and **Claude Opus 5.5** for code and documentation. Many commits written with Claude carry a `Co-Authored-By: Claude` line, so this is visible in the history. Every change was reviewed and merged by the team.

<br />

## Team

[@AhmedQw1](https://github.com/AhmedQw1), [@loneOnion](https://github.com/loneOnion), [@AmmarSaaed2](https://github.com/AmmarSaaed2). Code under the [MIT License](LICENSE).
