<div align="center">

<img src="app/public/pwa-192.png" alt="Barza app icon" width="84" />

# Barza | برزة

**Visit the farms and family shops of Al Dhafra. Collect a stamp at each one. Come back next season.**

A barza is the open Emirati sitting place where neighbours and guests gather.<br />
This app is that gathering for Liwa and the wider Al Dhafra region.

> **Judges:** everything you need is in **[JUDGES.md](JUDGES.md)**: live links, data-flow diagrams, how to run the tests, what is new, and which data is real.

[**Open the live app**](https://tatweer-8ce97.web.app) &nbsp;·&nbsp; [**Submission page**](https://tatweer-8ce97.web.app/submission) &nbsp;·&nbsp; [**Demo video**](https://tatweer-8ce97.web.app/media/barza-demo.mp4) &nbsp;·&nbsp; [**For the judges**](JUDGES.md)<br />
[Try it in two minutes](#try-it-in-two-minutes) &nbsp;·&nbsp; [How it's built](#how-its-built) &nbsp;·&nbsp; [Run it locally](#run-it-locally) &nbsp;·&nbsp; [Proof from 30 people](#proof-what-real-users-told-us)

<sub>Tatweer Hackathon, Track 2: Community &nbsp;·&nbsp; Arabic and English &nbsp;·&nbsp; Installable on any phone</sub>

<br />

<img src="docs/screenshots/phones.png" alt="Five phone screens: the Home screen with a 3D desert scene, Explore with a list of places, the Getting here trip planner with a 3D train, the Majlis board in Arabic, and the Arabic Home screen at night" width="100%" />

</div>

<br />

## The problem

Every winter, thousands of people drive out to Liwa for the dunes, the date farms and the Liwa Festival at Moreeb. They buy dates from a farm stall, coffee from a roadside kitchen, a woven piece from a family workshop. Then the season ends, they go home, and that shop never hears from them again.

Visitors have the opposite problem. Out on the Liwa crescent it is hard to tell which places are genuine, which are open, and how to get there without a four-hour drive.

Barza tries to fix both sides at once:

- **Visitors find places they can trust.** Every shop on the map has been checked by a person.
- **Showing up in person is rewarded.** Each visit earns a stamp and points, and the points turn into Arabic coffee, a craft, a box of Liwa dates or a night at a desert camp.
- **There is a reason to come back.** Points carry over the season, levels grow with every visit, and the Majlis board keeps people talking after the trip.

Since December 2026 a passenger train runs to Liwa, so the app also shows people how to get there without a car.

<br />

## Try it in two minutes

1. Open **[tatweer-8ce97.web.app](https://tatweer-8ce97.web.app)** on your phone. Tap the globe in the top bar to switch to Arabic and the whole layout flips right to left.
2. Go to **Explore** and switch between the list and the map. Tap *Near me* to sort by distance.
3. On Home, tap the Etihad Rail card. Pick *Dubai* as the start and *Liwa* as the destination to see the train compared with driving, the bus and a taxi.
4. Tap **Continue with Google** to sign in, then open **Darb** to see your stamp card.
5. Open **Majlis** to read what shops and visitors have posted.

To see the shop side, sign up with *I run a shop* and walk through the three steps. Your shop stays off the map until an admin verifies it.

<br />

## What's in the app

The tab bar has four tabs and never more, so a first-time visitor isn't faced with a wall of choices.

| Tab | What you do there |
| --- | --- |
| **Home** | See what's on this season, search for a place, and plan the trip from the Etihad Rail card. |
| **Explore** | About 25 hand-picked places across eight Al Dhafra areas (forts, beaches, islands, hotels and this season's events), each with a linked source. Verified local shops appear next to them as soon as they go live. List or map, filter by category, sort by distance. |
| **Darb** | Your stamp trail. Scan a shop's code, collect the stamp, earn points, use rewards, and move up from Guest to Friend to Family. Shops see **My shop** in this place, and admins see **Admin**. |
| **Majlis** | A community board for news, offers, events, questions and tips. Shops post offers, visitors ask questions, admins handle reports. |

Your account sits in the top bar. Sign in with Google in one tap, or with an email and password.

### For shops

- **Sign up in three steps:** create an account, add the shop, ask to be verified. The location is set with *Use my current location* or by tapping a satellite map, so nobody has to know their coordinates.
- **Name and story in Arabic, English or both.** Visitors see their own language when the shop has written it.
- **A real photo of the shop,** shrunk on the phone before upload so it needs no paid storage.
- **A live check-in code.** Once verified, the shop's phone shows a QR code that changes every 30 seconds. A full-screen counter mode keeps the screen awake, and the codes are made on the phone, so it works with no signal out in the dunes.
- **Visitor counts** on the shop dashboard, and a clear note when the shop isn't on the map yet.

### For admins

Review verification requests and decide to verify, ask for more information, or reject. Approve edits to shops that are already live. Take a shop off the map. Handle reports from the Majlis.

<br />

## Getting here by train

Etihad Rail started passenger trips from Abu Dhabi to Madinat Zayed and Liwa this winter. Most visitors don't know that yet, and the ones who do don't know how to get from Dubai or the airport to the station, or from the station to a farm.

The planner at `/getting-here` answers that on one screen:

- **Eleven starting points,** from Abu Dhabi and both main airports to Sharjah, Ras Al Khaimah and Fujairah, or *Use my location*. Your location never leaves the phone. It is only used to pick the nearest city.
- **Six destinations** in Al Dhafra, including Moreeb Dune for the Liwa Festival.
- **Door-to-door plans:** the metro or a taxi to the station, each train leg with its time and fare, and the last stretch from the station. Prices are per person, one way, with a note on what each one covers.
- **A straight recommendation.** It says so when a day trip by train isn't possible, or when a station hasn't opened yet (Al Mirfa, Al Dhannah and Al Sila are expected in early January 2027).
- **+100 Darb points** for arriving by train. The visitor shows today's ticket at a shop, and the shop confirms it on the visitor's phone.

Every fare, timetable and distance is in [`app/src/data/travel.ts`](app/src/data/travel.ts) with its source and the date it was last checked. The planning logic is in [`app/src/lib/trip.ts`](app/src/lib/trip.ts).

<br />

## Darb: stamps, points and rewards

<table>
<tr>
<td width="60%" valign="top">

A visitor scans the shop's code and the stamp lands in their Darb. Points follow four rules:

| Rule | Points |
| --- | ---: |
| First visit to a place | +50 |
| First stamp in one of the eight areas | +50 |
| Coming back on another day | +20 |
| Arriving by Etihad Rail | +100 |

So the very first stamp is worth 100 points, which is exactly one free Arabic coffee. The rewards are **coffee (100)**, **a craft (150)**, **Liwa dates (250)** and **a night at a desert camp (500)**.

To use a reward, the visitor opens a live ticket with a ticking clock, so a screenshot is easy to spot. The shop taps *Reward given* on the visitor's phone and the points are spent.

Points last for the season they were earned in plus one month (winter points run until 31 May), with a warning before they expire. Levels count every point ever earned, so spending never drops you a level.

</td>
<td width="40%" valign="top" align="center">
<img src="docs/screenshots/darb-reward.png" alt="A Darb card at the Friend level with a live reward ticket for Arabic coffee" width="100%" />
</td>
</tr>
</table>

<br />

## Why the QR code keeps changing

A printed QR code on a counter can be photographed and shared, and then anyone could "visit" from their sofa. The stamps would mean nothing, and the shops would be handing out real coffee for it.

So the shop's code is a SHA-256 hash of the shop's secret and the current 30-second window, made on the shop's phone. When a visitor scans it, the Firestore security rules work out the hash themselves and reject anything stale. The date comes from the server's clock, not the phone's, and each visitor gets one check-in per place per day. There are no Cloud Functions: the rules do the checking.

Only the shop and admins can read the shop's secret, and a check-in can't be edited or deleted once it is written.

<br />

## Built for Arabic from the start

Every screen, button, empty state and error message exists in Arabic and English, with a full right-to-left layout in Arabic. Body text uses **Readex Pro**, which was drawn for both scripts, so switching language doesn't change the feel of the app. Shops write their own name and story in either language or both, and account emails arrive in the visitor's language from the team's own Gmail address rather than a generic no-reply one.

<br />

## Who can be trusted

Every shop carries one of three badges wherever it appears:

| Badge | Meaning |
| --- | --- |
| **Registered** | Signed up. Not on the map yet. |
| **Verified** | An admin checked an official reference for the shop. It is on the map and gets a check-in code. |
| **Made in Al Dhafra** | Verified, and grown or made in the region. |

Once a shop is verified, any change to its name, location, photo or story waits for an admin, while the shop stays live with the details that were already checked. An email address has to be confirmed before a shop can ask to go live or anyone can post on the Majlis. Google accounts count as confirmed. Collecting stamps and using rewards never waits for it.

<br />

## The look

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/desktop-dark.png" />
  <img src="docs/screenshots/desktop-light.png" alt="The Barza home page on a desktop screen, with the headline Visit the farms and family shops of Al Dhafra next to a 3D desert scene in an arched frame" width="100%" />
</picture>

<sub>The desktop home page. It follows your GitHub theme here, and your phone's theme in the app.</sub>

- **Desert at golden hour.** Warm sand, palm green and a Sadu weaving border under every scene. At night the sun becomes a moon and the sky fills with stars.
- **Four small 3D scenes,** each in an arched frame: dunes, a palm oasis and a Liwa fort on Home; the Darb card; an Etihad Rail train crossing the sand on the trip planner; and a majlis tent on the board. They are written in plain WebGL with no 3D library or model files, load after the page is ready, hold still for people who prefer reduced motion, and are skipped on low-end devices.
- **Installable.** A full PWA with home-screen icons, cached fonts and map tiles, and an offline notice.
- **Light on data.** No UI framework, just CSS with design tokens. The map and the database load only on the screens that need them.

<br />

## How it's built

```
Browser   React 19 · TypeScript · Vite 8 · PWA
   │
   ├── Firebase Auth ─────── Google or email sign-in, email confirmation, roles
   ├── Cloud Firestore ───── shops, check-ins, rewards, board posts
   │      └── firestore.rules ── who can read and write what, the QR hash check, server dates
   └── Firebase Hosting ──── deployed from main by GitHub Actions, a preview link on every PR
```

```
app/
├─ firestore.rules   Security rules
├─ tests/            Rule tests against the Firestore emulator
├─ email-templates/  The password reset email
└─ src/
   ├─ pages/         Home, Explore, GettingHere, Passport (Darb), Checkin, Community, Vendor, Admin, Login
   ├─ components/    Map, location picker, shop QR, reward and rail tickets, 3D scenes, board
   ├─ hooks/         Auth, check-ins, rewards, rail bonuses, shop streams, theme, saved places
   ├─ lib/           Check-in hashing, points ledger, trip planner, 3D desert, geo, photo resizing
   ├─ data/          Places and events with sources and photo credits, rail data
   └─ i18n/          en.json and ar.json
```

<details>
<summary><b>Firestore collections</b></summary>

<br />

| Collection | Holds |
| --- | --- |
| `users/{uid}` | Role, with `checkins`, `redemptions` and `rail` bonuses under it |
| `vendors/{uid}` | Public profile in Arabic and English, cover photo, trust tier, with `visits` under it |
| `vendor_photos/{uid}` | Full shop photo |
| `vendor_changes/{uid}` | Edits to a verified shop, waiting for review |
| `vendor_secrets/{uid}` | The secret the live QR codes are made from |
| `verification_requests` | The admin review queue |
| `posts`, `reports`, `post_limits` | The Majlis board and its moderation |

</details>

**Points are never stored.** The app adds them up from check-ins, rail bonuses and used rewards, and the security rules check each of those when it is written. There is no balance field to tamper with.

The roles are visitor, vendor and admin. People pick visitor or vendor when they sign up and can switch in their account. Admin is never a choice: it is set by hand in the Firebase console, and the rules stop anyone from granting it to themselves.

<br />

## Run it locally

You need Node.js 20.19+ (or 22.12+) and a Firebase project with **Google** and **Email/Password** sign-in and a **Firestore** database turned on.

```bash
git clone https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA.git
cd Tatweer_Community_DiamondAAA/app
npm install
cp .env.example .env.local   # paste your Firebase web config here
npm run dev
```

To try it on a phone, run `npm run dev -- --host` and open the **Network** address Vite prints, on the same Wi-Fi.

To make yourself an admin, sign up in the app, open `users/<your uid>` in the Firebase console and set `role` to `admin`.

| Command (from `app/`) | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Type-check and build |
| `npm run preview` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run test:rules` | Security rule tests in the Firestore emulator (needs Java 21+) |

### Deploy

Every push to `main` builds the app and publishes it to Firebase Hosting through [`deploy.yml`](.github/workflows/deploy.yml), and every pull request gets its own preview link through [`preview.yml`](.github/workflows/preview.yml). The workflow publishes the website only, so when `firestore.rules` changes, publish the rules too:

```bash
npx firebase-tools deploy --only hosting,firestore:rules --project <your-project-id>
```

The one-time setup (service account, repository variables, Google sign-in, sending email through Gmail, the first admin) is written out in [`app/FIREBASE_SETUP.md`](app/FIREBASE_SETUP.md). Every screen, flow and rule is described in [`docs/app-documentation.md`](docs/app-documentation.md).

<br />

## Changes since Milestone 3

What changed from 16 December 2026 to the final submission. Each line links to its pull request.

**Main changes**

- **New name and icon.** The app became Barza | برزة, with a new Kufi wordmark icon and a link preview image ([#24](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/24), [#30](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/30)).
- **Easier first visit.** Continue with Google, email links that open inside the app, and four tabs instead of six (Home, Explore, Darb, Majlis) ([#24](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/24), [#25](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/25)).
- **Golden-hour redesign.** Colours taken from Al Dhafra and sadu weaving, Kufi headings, a two-column desktop layout, and the 3D scenes set in arched frames that nothing covers ([#26](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/26)).
- **Livelier 3D.** The camels now walk with a real stride, and the caravan sets off and the train glides in each time a scene opens ([#34](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/34)).
- **Install on phones.** A bottom sheet offers to install the app: one tap on Android, three short steps on iPhone ([#35](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/35)).
- **Submission page.** A page not linked from the app, with the demo video (English captions), the live app and repo links, and the 8-slide deck with a PDF download ([#31](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/31), [#33](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/33), [#34](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/34)).
- **README rewrite** with new screenshots, and the code is now under the [MIT License](LICENSE) ([#29](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/29), [#32](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/32)).

**Small fixes**

- Phones no longer show a square box around the arched 3D scenes ([#28](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/28)).
- On computers set to reduce motion, the 3D no longer freezes: the camera holds still while the caravan, falcons and train keep moving slowly ([#32](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/32)).
- Unknown links go to Home instead of a blank page ([#32](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/32)).
- Plainer Arabic on the email-confirmed screen, and the local wording kept across tabs and buttons ([#25](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/25)).
- Rule tests pinned to `firebase-tools@14` so they run on Java 21+, and the docs updated to the Barza name ([#32](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA/pull/32)).

<br />

## Proof: what real users told us

On 18 and 19 December 2026 we ran an anonymous survey of people who might visit Liwa. **30 people answered.** We collected no names, emails or other personal data, and nobody under 18 took part.

The sample is small, young and mostly from Abu Dhabi city, so read it as a first signal, not as the whole UAE: 21 were aged 18 to 24, 3 were 25 to 34, 2 were 35 to 49 and 4 were 50 or older, and 26 of the 30 live in Abu Dhabi city.

**What they told us**

- **70% (21 of 30) have never been to Liwa.**
- **53% (16 of 30)** agree it is hard to know which local places are genuine.
- **80% (24 of 30)** would trust a shop more if it had been officially checked.
- **57% (17 of 30)** say points would make them come back. The reward they wanted most was **a free night at a desert camp** (10 people), then a discount (8).
- Asked why they didn't buy from a place again: **forgot its name or where it was (12)**, too far (12), no way to contact it (11), no reason to return (11).
- **57% (17 of 30)** rated an Etihad Rail day trip to Liwa 4 or 5 out of 5, and **47% (14 of 30)** find planning the trip hard.
- **73% (22 of 30)** find places on Instagram, TikTok or Snapchat. Only **10% (3 of 30)** use official tourism sites.

**Where each finding shows up in the app**

| Finding | Feature | In the code |
| --- | --- | --- |
| 53% can't tell which places are genuine, 80% trust a checked shop more | **Verified badge.** Shops stay off the map until an admin checks them, and every shop shows Registered, Verified or Made in Al Dhafra. | Badge in [`PlaceSheet.tsx` L143-L148](app/src/components/PlaceSheet.tsx#L143-L148), tiers only an admin can change in [`firestore.rules`](app/firestore.rules#L167-L257) |
| 12 forgot the name or place, 11 had no way to contact it | **Stamp trail and saved places.** Darb lists every shop you have visited by name with your visit count. A heart saves any place to a *Saved* filter in Explore. Shops can add a WhatsApp button. | Visited shops in [`Passport.tsx` L58](app/src/pages/Passport.tsx#L58), [`useSaved.ts`](app/src/hooks/useSaved.ts) and the filter in [`Explore.tsx` L147](app/src/pages/Explore.tsx#L147), WhatsApp in [`PlaceSheet.tsx` L177](app/src/components/PlaceSheet.tsx#L177) |
| 57% say points would bring them back, 11 had no reason to return, the top reward is a desert camp night | **Points and rewards.** +20 for coming back on another day, and a night at a desert camp is the top reward (500 points). | [`REWARD_COST` in `rewards.ts` L21](app/src/lib/rewards.ts#L21), points rules under [Darb](#darb-stamps-points-and-rewards) |
| 57% like a rail day trip, 47% find planning hard, 70% have never been, 12 said it's too far | **Train trip planner.** Door to door from 11 starting points, train compared with car, bus and taxi, and +100 points for arriving by train. | [`plan()` in `trip.ts` L194](app/src/lib/trip.ts#L194), [`travel.ts`](app/src/data/travel.ts) |
| 73% find places on social apps, 10% on official sites | **Share button** on every place, which opens the phone's own share sheet. | [`PlaceSheet.tsx` L102](app/src/components/PlaceSheet.tsx#L102) |

**What we learned and changed.** We ran the survey after the features were built, so it tested our guesses rather than shaping them, and most held up. What surprised us is that almost nobody uses official sites to find places, so we added reaching visitors where they already look, on Instagram, TikTok and Snapchat, to [What's next](#whats-next).

<br />

## What's next

These are not built yet. They are what we would do with a season of real use.

- **More shops on the map.** Right now verification is done by hand, one shop at a time. The next step is visiting farms and workshops around Liwa with the sign-up flow open on a phone.
- **Reach visitors on social apps.** 73% of the people we asked find places on Instagram, TikTok or Snapchat, and 10% on official tourism sites. Verified shops should be easy to find and share there.
- **Notes for shops.** A short weekly summary of visits, so a shop owner can see which weeks were busy without opening the app.

<br />

## Team

Built for the Tatweer Hackathon, Track 2: Community, by

- [@AhmedQw1](https://github.com/AhmedQw1)
- [@loneOnion](https://github.com/loneOnion)
- [@AmmarSaaed2](https://github.com/AmmarSaaed2)

The code is under the [MIT License](LICENSE). Place photos come from Wikimedia Commons under their own licences, credited in the app.

**Use of AI tools:** we built Barza with the help of GitHub Copilot and Claude Opus 5.5 for code and documentation. Every change was reviewed and merged by the team ([details](JUDGES.md#6-use-of-ai-tools)).

<div align="center">
<br />
<sub>Made for the people of Al Dhafra and everyone who drives, or now rides the train, out to see them.</sub>
</div>
