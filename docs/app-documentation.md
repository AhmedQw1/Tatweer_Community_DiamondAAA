# Barza (برزة): full documentation

Written on 10 December 2026 for Milestone 3 (`main` at commit `f2c3d1d`), with the test count, routes and tabs brought up to date on 19 December 2026. For everything added since (Google sign-in, the four-tab layout, the Getting here train planner, install on phones, the submission page), see [Changes since Milestone 3](../README.md#changes-since-milestone-3) in the README and [JUDGES.md](../JUDGES.md).

## Overview

Barza is a mobile-first web app (an installable PWA) that connects seasonal visitors with checked local businesses in Liwa and the wider Al Dhafra region, and gives visitors a reason to come back. It is live at [tatweer-8ce97.web.app](https://tatweer-8ce97.web.app/), built for Tatweer Hackathon Edition 2, Track 2: Community. The code is in [AhmedQw1/Tatweer\_Community\_DiamondAAA](https://github.com/AhmedQw1/Tatweer_Community_DiamondAAA); this document describes `main` as of commit `f2c3d1d` (PR 13).

**The problem.** Visitors come to Al Dhafra for a season and leave. The date farms, weaving studios, camps and home kitchens that make the region worth visiting rarely see them again. Visitors also have no easy way to tell which sellers are genuine.

**What the app does about it.**

- **Visitors** find places on a list and a map, see a trust badge on every shop, scan a shop's QR code to collect a region stamp and points, and spend points on rewards at the counter.
- **Vendors** sign up in three steps, set their location on a map, and ask to be verified. Once an admin checks one official reference, they appear on the map, get a printable check-in QR code, and see how many people visited.
- **Admins** verify or reject vendors, take a shop off the map, and moderate the Majlis, the community board where everyone can post news, offers, events, questions and tips.

**The core loop**, end to end: a vendor registers, an admin verifies them, the vendor shows their QR, a visitor scans it and gets a stamp and points, the vendor's visitor counter goes up, and the visitor later spends points on a reward at a shop.

**At a glance**

| Item | Value |
| --- | --- |
| Live site | [tatweer-8ce97.web.app](https://tatweer-8ce97.web.app/) |
| Firebase project | `tatweer-8ce97` |
| Languages | English and Arabic, full right-to-left layout |
| Screens | Home, Explore, Getting here, Darb, Check-in, Majlis, Account, My shop, Admin, Submission |
| Roles | Visitor, Vendor, Admin |
| Regions | 8: Liwa, Madinat Zayed, Ghayathi, Mirfa, Ruwais, Jebel Dhanna, Delma, Sila |
| Stack | React 19, TypeScript 6, Vite 8, Firebase Auth and Firestore, Leaflet with OpenStreetMap |
| Hosting | Firebase Hosting, deployed by GitHub Actions on every push to `main` |

## Roles and what each one sees

Every account has one role, stored as `role` on `users/{uid}`. At sign-up people choose Visitor or Vendor; Admin is never offered and is set by hand in the Firebase console. A fourth value, `host` (the old "Youth host" option), was removed from sign-up. Any old account that still has it is treated exactly like a visitor everywhere, and its badge reads "Visitor".

| Role | How you get it | Bottom tabs | What you can do |
| --- | --- | --- | --- |
| Signed out | Nothing | Home, Explore, Darb, Majlis (account in the top bar) | Browse Home, Explore and the map, read the Majlis. The Darb and Check-in screens ask you to sign in. |
| Visitor | Choose "Visitor" at sign-up | Home, Explore, Darb, Majlis | Scan shop QR codes, collect stamps and points, use rewards, save places, post and report on the Majlis. |
| Vendor | Choose "Vendor" at sign-up, or start at `/vendor` | Home, Explore, My shop, Majlis | Add a shop, ask for verification, get the check-in QR once verified, see visitor counts, post offers on the Majlis. |
| Admin | Set `role` to `admin` by hand in the console | Home, Explore, Admin, Majlis | Verify, send back or reject vendor requests, remove or restore a shop on the map, pin, mark official, hide or delete posts, handle reports. |

**Screens that refuse the wrong role.** The Darb tells vendors and admins it is for visitors and links them to their own area. Check-in says "Check-ins are for visitor accounts." My shop tells admins to use the Admin area, and tells visitors it is for vendors, with a button to switch. Admin shows "Admins only." to everyone else. The security rules enforce the same limits on the server, so hiding a tab is never the only protection.

**Home adapts to the role.** The hero button reads "Join now" when signed out, "My account" for visitors, "Open dashboard" for vendors and "Review requests" for admins. A signed-in visitor sees "Welcome back, {first name}". The Darb card shows only for visitors and signed-out people. The "Run a business in Al Dhafra?" card shows only when signed out.

**Switching account type.** Someone who picked the wrong type can fix it in Account (and from the My shop page). The switch only goes between visitor and vendor, asks for confirmation first, and is refused once the account has a shop listing, so a live shop can never lose its owner. Such vendors see "Your account has a shop listing, so it stays a vendor account. To change it, contact the Barza team." Admins can change any role.

## Screens and features

The app has ten routes inside one shared layout, plus the stand-alone `/submission` page. Home loads with the first page; the others are loaded on demand, and Explore, Majlis, Darb and Account are fetched in the background once the browser is idle so switching tabs feels instant.

| Route | Screen | Who it is for |
| --- | --- | --- |
| `/` | Home | Everyone |
| `/explore` | Explore (list and map) | Everyone |
| `/community` | Majlis (community board) | Everyone reads, signed-in members post |
| `/passport` | Darb (stamps, points, levels, rewards) | Visitors |
| `/checkin` | Scan and check in | Visitors |
| `/login` | Sign in, sign up, reset password, or Account when signed in | Everyone |
| `/vendor` | Vendor sign-up and My shop dashboard | Vendors |
| `/admin` | Admin: Requests, Vendors, Reports | Admins |
| `/getting-here` | Getting here: the Etihad Rail trip planner | Everyone |
| `/auth/action` | Opens email links (confirm email, reset password) inside the app | Everyone |
| `/submission` | Hackathon submission page: demo video, deck, links (not linked from the app) | Judges |

### Shared layout

- **Top bar:** logo and "Barza" (links Home), the navigation links on wide screens, a light/dark theme button, and a language chip that switches between English and العربية.
- **Bottom tab bar** on phones, with the same links as the top bar. The links depend on the role (see Roles).
- **Offline banner:** "No signal. Pages you've already opened still work." whenever the browser reports no connection.
- A "skip to content" link for keyboard users, scroll-to-top on every page change, and a loading skeleton while a screen's code downloads.

### Home

Top to bottom:

1. **Hero** with a drawn desert landscape, the eyebrow "Liwa · Al Dhafra", the headline "Visit the farms and family shops of Al Dhafra" (or "Welcome back, {name}"), the role-aware button, and the search box.
2. **Home search.** Typing shows the best four matches right under the box, each with its category icon, region and category. Tapping a match opens that place in Explore. A "See all N in Explore" link (or pressing Enter) opens Explore with the same words already in its search box. With no matches it says "Nothing matches that yet." and offers "Browse everything in Explore". Search matches English and Arabic names, descriptions, region and category names, ignores case and Arabic diacritics, and treats ى/ي and ة/ه as the same letter, so "الظفره" finds "الظفرة".
3. **Install card** ("Install Barza") when the browser can install the app, or iPhone instructions ("Tap Share, then Add to Home Screen"). It can be dismissed for good.
4. **"What are you looking for?"** Six illustrated category tiles: Food, Crafts, Heritage, Nature, Stay, Events. Each opens Explore filtered to it.
5. **"Worth the drive"**: up to six verified or Made in Al Dhafra places (Made in Al Dhafra first), excluding events, in a sideways rail. Without verified vendors it shows real public places that have a photo, spread across areas, with a note that no shops are verified yet.
6. **Darb card** (visitors and signed-out people only): "Eight regions, eight stamps", the row of eight region stamps filled from the visitor's real check-ins ("3 of 8 stamps"), and "Open your Darb".
7. **"Happening soon"**: the next three events that are on now or coming up, with a date block and their date range, linking to Explore. Ended events are hidden.
8. **"Pick a region"**: eight region chips, each with the number of places there, linking to Explore filtered by region.
9. **"How it works"**: three steps, Find a place, Scan the code, Spend your points.
10. **"How we check shops"**: the three trust badges and what each means.
11. **"Run a business in Al Dhafra?"** card with "List your shop" (signed out only).
12. Footer: "Built for the Tatweer Hackathon, Community track."

### Explore and the map

- **Search box** with the same matching as Home. Arrives pre-filled when coming from Home search.
- **Category chips:** All, Food, Crafts, Heritage, Nature, Stay, Events.
- **Toolbar:** a live result count ("12 places"), a region chip when a region filter is on (tap to clear), **Saved** (with a count) to show only hearted places, **Verified only**, and **Near me**.
- **Near me** asks for the phone's location, then sorts the list by distance and shows "4.2 km" on each card. If permission is refused it explains how to allow it.
- **Place cards:** a drawn cover scene for the category (varied per place), name, region, category, distance, short description, a trust badge for Verified or Made in Al Dhafra places, a date badge for events, and a heart to save.
- **List and Map views.** Phones switch between them with a List/Map toggle; screens 1200 px and wider show both side by side. The map uses OpenStreetMap tiles, coloured pins per category, a highlighted pin for the selected place, a blue dot for "me", and zooms to fit the current results. The map code (Leaflet) only downloads when needed, and is preloaded when the browser is idle.
- **Place details sheet** (opens from a card, a pin, a Home link or a shared link `/explore?place=<id>`): category art, name, region, category and distance, save heart, trust badge or event date, description, and buttons for **Directions** (Google Maps), **Share** (the phone's share sheet, or copy link), **Message on WhatsApp** when the vendor gave a number, and **Check in here** for real vendors. On phones it slides up from the bottom and can be swiped down or closed with Escape.
- **Empty state:** a fennec fox over a dune, "No places match your filters." and "Clear filters".
- **Saved places** are stored on the device only (browser storage), not in the account.

### What Explore lists

Explore, Home and the map share one live list. As soon as at least one vendor is verified in Firestore, the list is the real verified vendors plus every built-in public place, hotel and event. Until then, or if Firestore cannot be reached, it shows the built-in list alone with the note "No local shops are verified yet." A real vendor's area is set to the nearest of the eight region centres to its map pin, and its vendor category is mapped to an Explore category: dates, camel dairy, honey and home food become Food; sadu and other become Crafts; tours and activities become Heritage.

### Trust badges and verification tiers

| Tier (stored value) | Badge shown | Meaning | On the map? | QR code? |
| --- | --- | --- | --- | --- |
| `registered` | Registered (no tick; not shown on Explore cards) | Signed up, papers not checked yet | No | No |
| `verified` | Verified | Our team has checked their licence or permit | Yes | Yes |
| `producer` | Made in Al Dhafra | Verified, and they grow or make it here | Yes | Yes |

Only an admin can change the tier. In the vendor's own tier tracker the top level is labelled "Made locally" and the summary reads "Verified · Made in Al Dhafra · From {village}". The verification routes a vendor can pick are: UAE PASS (pending integration), trade licence, food permit, farm registration or festival participation, programme membership (Sougha, Ma'an, ADSS), and community endorsement. The vendor types one licence, permit or reference number.

### Vendor sign-up (three steps)

A stepper shows Account, Profile, Verify.

1. **Account:** display name, email, password (8+ characters) and "I confirm I am 18 or older". Creates a vendor account.
2. **Business profile:** business name, category (Dates, Camel dairy, Honey, Sadu weaving, Home food, Tours and activities, Other), village or farm, **shop location**, "About you and your shop" (optional), and WhatsApp number. The listing is saved as `registered`.
3. **Get verified:** pick a verification route, type the reference, and tap "Request verification". The section is marked "(needed to go live)".

### Location picker

Vendors never type coordinates. The picker offers a big **Use my current location** button (high-accuracy GPS) and a map that opens on Liwa. Tapping the map drops the pin, and the pin can be dragged to adjust it. A Satellite/Map switch changes between Esri satellite imagery (the default, so a farm is easy to spot) and OpenStreetMap streets. A status line says "Tap the map to place your shop." or "Location set. Drag the pin if it needs adjusting." Coordinates are rounded to 5 decimal places (about 1 m). Saving without a pin is refused with a message.

### My shop (vendor dashboard)

- **Header:** shop initial, name, village and category, and **Edit details** (opens the same profile form; editing never changes the tier).
- **Go-live status** while not verified: "Your shop is not on the map yet" with three steps (send a request, our team reviews it, you appear on the map and get your QR code). While a request is pending it switches to "Waiting for review" and says the page updates by itself. If the last request was sent back or rejected it says so and shows the admin's reason.
- **Visitors** card once verified: check-ins Today, All check-ins, and People (distinct visitors), live. Plus "Your shop is live on Explore and the map."
- **Live check-in QR code** (verified shops only; locked with an explanation before that): a new code every 30 seconds with a bar showing the time left, **Show full screen** for the counter (keeps the screen awake, with the hint in English and Arabic), and **New secret**, for when a phone or account may have been in someone else's hands. The codes are SHA-256 of the shop's secret and the 30-second window, made on the phone, so they work without signal; the security rules compute the same hash from the server clock and accept a code for about a minute.
- **Edit details on a verified shop** sends the changes for review instead of saving them: a "Changes waiting for review" card lists what changed and can be cancelled. Visitors keep seeing the checked details until an admin approves. If declined, the card shows the admin's reason.
- **Shop photo**: one photo, shrunk on the phone to a ~1280 px WebP or JPEG under 300 KB (stored in `vendor_photos`) plus a ~400 px cover under 40 KB on the listing for cards.
- **Verification level** tracker (Registered, Verified, Made locally).
- **Get verified** form, shown only when not verified and no request is pending.
- **Verification requests** history, each with its route, status (Pending, Verified, Needs more info, Rejected) and the admin's reason.

### Check-in

- **Scanner:** opens the back camera with an on-screen frame. If the camera is blocked it says so and offers **Scan from a photo** (pick an image of the code). A code that is not an Al Dhafra check-in link shows "That isn't an Al Dhafra check-in code."
- Visitors can also scan with their normal phone camera. The QR holds a link to `/checkin?v=<vendor id>&c=<code>`, which opens the app straight on the check-in. If they are signed out, they sign in and land back on the same check-in.
- **Result:** the region stamp for the shop's area, "Stamp collected at {shop}!", the points earned with the rules behind them (for example "+100 points: Visit a new place +50, Open a new region +50"), the points to spend, the "Came by Etihad Rail today?" button, and buttons to open the Darb or see the place. A second scan the same day says "You already checked in at {shop} today. Come back tomorrow for more points."
- **Errors in plain words:** shop not found, shop not verified yet, your own shop, or "This QR code is no longer valid. Ask the shop for their current code."

### Darb

The Darb ("path" or "trail") is the visitor's stamp collection: "Your trail across Al Dhafra: one stamp for each of the 8 regions, and points for every visit."

- **Level card:** current level with its illustration, total points, number of places visited, and a progress bar with "N points to {next level}" or "You're family now".
- **Level ladder:** Guest, Friend, Family with their point thresholds.
- **Scan a QR to check in** button and the points rule.
- **Region stamps:** eight illustrated seals, one per region, each Collected or Not collected.
- **Places you've visited:** each shop with its visit count and a link to it on the map.
- **Rewards:** three rewards with a progress bar each, and "Use reward" when the visitor has enough points to spend.

Points, levels and rewards are explained in their own section below.

### Reward ticket

Tapping **Use reward** opens a full-screen ticket to show at the counter: "Reward ticket", the reward, the visitor's name, a live clock ticking every second and today's date (both in UAE time), so a screenshot is easy to spot. The text tells the shop to check the clock is moving, hand over the reward, then tap **Shop: reward handed over**. That records the reward and spends its points; the ticket then says "Enjoy! We've taken the points for this reward." "Not now" or Escape closes it without spending anything.

### Majlis (community board)

- **Composer** for signed-in members: choose a type (News, Offer, Event, Question, Tip; Offer is only for vendors and admins), write up to 500 characters (at least 3) with a live counter, and optionally link a place from the live list. Each type has its own local example placeholder. Shows the guideline "Be polite and only post what you know is true."
- **Filters:** All, Official notices, News, Offers, Events, Questions, Tips.
- **Post card:** author initial and name, role badge (Visitor, Vendor, or "Official" for admins), time ago ("3 hours ago", or a date after a week), "edited" if changed, type chip, the text (shown in its own direction, so Arabic and English mix correctly), and a linked place that opens in Explore. Pinned posts sort to the top; official posts are highlighted.
- **Actions:** authors can Edit and Delete (with "Tap to confirm") their own posts. Anyone signed in can Report someone else's post once, choosing Spam, Offensive, Misleading or Other. Admins also see Pin/Unpin, Mark official/Remove official and Hide/Unhide on every post, and see hidden posts with a "Hidden" label.
- **Slow-down:** one post every 30 seconds per account, enforced by the server; the app shows "You're posting quickly. Please wait N seconds."
- Signed-out people can read but see "Sign in to post in the Majlis."

### Admin area

A "Pending: N" badge and three tabs:

- **Requests:** one card per pending verification request with the vendor name, route, the reference they typed, a Verified/Made in Al Dhafra choice, a reason box, and **Verify**, **Needs info** or **Reject**. A reason is required for Needs info and Reject and is shown to the vendor. Verify updates the request and the vendor's tier together. Empty state: a camel asleep under the moon, "All caught up".
- **Vendors:** every listing sorted by name, with "N live of M". A live shop has **Remove verification** (takes it off the map, back to Registered); a registered one has **Verify**, which also closes any open request for it so the vendor's page stops saying "under review".
- **Reports:** reported posts grouped per post, most-reported first, with the count, the reasons, and the post itself. Actions: **Hide**, **Delete**, or **Keep post** (or **Dismiss** if the post is already gone). Each action clears that post's reports.

### Account

Signed out, `/login` has Sign in and Create account tabs, a show/hide password button, "Forgot password?" (sends a reset email), and at sign-up a display name, the Visitor/Vendor choice with a one-line description each, and the 18+ checkbox. Errors are in plain words, for example "Wrong email or password.", "An account with this email already exists." and "Too many attempts. Please try again in a few minutes." Pages like Check-in send people here with `?next=` and bring them back after sign-in; only same-site paths are accepted.

Signed in, it shows the profile card (initial, name, email, role badge), a link to the Vendor dashboard or Admin queue, the account type switch, Language and Appearance (light/dark) rows, and Sign out.

### Illustrations

All art is hand-drawn SVG in one style: flat shapes, no outlines, soft layered dunes, a sun by day and a moon with stars at night. Every colour comes from the theme, so the art works in light and dark mode, and nothing is a downloaded image.

- **Hero landscape** on Home and the Darb card (upgraded to 3D on capable devices, see below).
- **Category scenes:** a dallah for Food, a sadu loom for Crafts, a watchtower for Heritage, palms for Nature, a tent for Stay, a festival camel for Events. Place covers reuse these with the sun moved per place so cards don't look identical (a stand-in until real photos).
- **Region stamps:** a scalloped seal per region with its own scene, for example palms on high dunes for Liwa, a camel for Madinat Zayed, a dhow for Mirfa, flamingos for Ruwais and an island palm for Delma. Uncollected stamps are faded.
- **Level art:** Guest is a traveller in kandura and ghutra arriving at the oasis, Friend is coffee being poured for you, Family is sitting around the fire at the tent.
- **Empty states:** a fennec fox (nothing found), footprints toward a palm (no visits yet), the Darb booklet (sign in), cushions and coffee (quiet Majlis), a sleeping camel (all caught up), a shop stall, a stall with a QR sign (check-in), and a carved wooden door (staff only).

### 3D touches

A few places get depth, built so the app stays as light as before:

- **3D hero scene** on Home and the Darb level card: low-poly dunes with a tall Moreeb-style dune behind, a palm oasis with swaying leaves, a round Liwa-style fort tower, and the sun, or the moon, stars and lit fort windows in dark mode. The camera drifts slowly and follows the mouse a little on computers.
  - It is drawn with plain WebGL in `src/lib/desertScene.ts`: no 3D library and no model files, about 5 kB gzipped. The shapes are built from code when it starts.
  - The flat SVG landscape always paints first. The 3D code loads only when the browser is idle, then fades in, so it never delays the first screen.
  - When the visitor prefers reduced motion (for example Windows "Animation effects" off), it shows as a still 3D frame with no movement.
  - It is skipped, and the flat landscape stays, when the visitor has Data Saver on, the device reports under 4 GB of memory or under 4 CPU cores, WebGL is missing, or the GPU drops the context.
  - It draws only while on screen and while the tab is visible, at 30 fps on phones, with the pixel count capped. If the first frames are slow it stops animating and keeps a still frame.
- **Collected region stamps** on the Darb spin in like coins and tilt toward the cursor (CSS only).
- **Reward ticket** tilts in 3D with the mouse, or with the phone on Android, and a foil shine keeps drifting across it, one more sign that it is live and not a screenshot (CSS plus a small `useTilt` hook). iPhones get the shine without the phone tilt, since iOS would ask for motion permission.

## User flows, step by step

### 1. A vendor goes from sign-up to live

1. The vendor opens `/vendor` (or Home's "List your shop", or signs up at `/login` choosing Vendor).
2. **Account step:** name, email, password, 18+ box. A `users/{uid}` profile is created with `role: vendor`.
3. **Profile step:** business name, category, village, location (GPS button or tap the map), story, WhatsApp. A `vendors/{uid}` listing is created with `verification_tier: registered`. It is not public yet.
4. The dashboard shows "Your shop is not on the map yet". The vendor picks a verification route, types the reference number and taps **Request verification**. A `verification_requests` document is created with `status: pending`.
5. The page switches to "Waiting for review" and updates by itself.
6. An admin decides (flow 2). If verified, the vendor's page shows the Visitors card, the QR code and "Your shop is live on Explore and the map." without a reload.
7. The first time a verified vendor opens My shop, the app creates the shop's secret in `vendor_secrets/{uid}` and starts drawing the live QR from it. The vendor keeps it open at the counter, full screen.
8. If the admin chose Needs info or Reject, the vendor sees the reason and can send a new request.

### 2. An admin reviews a vendor

1. The admin opens Admin. The Requests tab lists every pending request with a count.
2. They check the reference the vendor typed against the route (for example a trade licence number).
3. They choose the tier, Verified or Made in Al Dhafra, and tap **Verify**. The request becomes `verified` and the vendor's tier changes in the same write.
4. Or they type a reason and tap **Needs info** or **Reject**. The vendor's listing stays Registered.
5. Later, from the Vendors tab, they can **Remove verification** if a shop breaks the rules (it drops off the map and its QR stops working, since check-ins need a verified shop), or **Verify** a registered shop directly, which also closes its open request.

### 3. A visitor collects a stamp

1. The visitor signs up at `/login` as a Visitor (or is already signed in).
2. At the shop they open Darb, tap **Scan a QR to check in** and point the camera at the shop's QR. Or they scan it with the phone's own camera, which opens the app's check-in link.
3. If signed out, they are sent to sign in and brought back to the same check-in.
4. The app checks the shop exists, is verified and is not their own, then writes two documents in one batch: the visitor's check-in `users/{uid}/checkins/{vendorId}_{day}` and the shop's visit `vendors/{vendorId}/visits/{uid}_{day}`.
5. The server accepts it only if the code matches the shop's current secret, the day is today in UAE time by the server clock, and there is no check-in for that shop today.
6. The visitor sees the region stamp, the points earned (+50 for a new place, +50 more for a new region, +20 for a return on another day) and their points to spend. If they came by train, they can show their ticket for the +100 rail bonus. The vendor's Visitors counter goes up live.
7. A second scan the same day shows "You already checked in at {shop} today."

### 4. A visitor uses a reward

1. In the Darb, a reward shows **Use reward** once the points to spend cover its cost.
2. At the counter the visitor taps it. The full-screen reward ticket opens with a ticking UAE clock.
3. The shop checks the clock is moving (not a screenshot), hands over the reward, and taps **Shop: reward handed over** on the visitor's phone.
4. A `users/{uid}/redemptions` document is written at the reward's fixed cost. The points to spend drop by that amount at once; the visitor's level does not change.

### 5. Posting and moderating in the Majlis

1. A signed-in member picks a type, writes the post, optionally links a place, and taps **Post**. The post and the member's `post_limits` timestamp are written together; a second post within 30 seconds is refused.
2. The post appears at the top for everyone in real time.
3. Another member taps **Report** and picks a reason. One report per person per post is kept.
4. The admin sees it under Admin > Reports, grouped with any other reports on that post, and chooses Hide, Delete or Keep. The reports are cleared.
5. Admins can also pin a post, mark it as an official notice, or hide and unhide it directly from the Majlis.

### 6. Fixing a wrong account type

1. A visitor who meant to be a vendor opens `/vendor` or Account and taps **Switch to a vendor account**.
2. A confirmation explains what changes; **Yes, switch** updates `role`.
3. The tabs change at once (Darb is replaced by My shop) and the vendor continues at the Profile step.
4. The reverse switch works the same way, until the account has a shop listing.

## Points, levels, stamps and rewards

Points are never stored anywhere. The app adds them up from the visitor's check-ins each time, and every check-in was checked by the security rules when it was written, so nobody can type in a points number.

**Earning points.** Four rules, shown as a card on the Darb and under the scanner:

| What you do | Points |
| --- | --- |
| Visit a new place (first check-in at a shop) | **+50** |
| Open a new region (extra, the first check-in in each of the 8 regions) | **+50** |
| Come back to a place on another day | **+20** |
| Arrive by Etihad Rail (the shop checks today's train ticket after you check in; once a day) | **+100** |

- So a visitor's very first stamp is worth 100 points, which is exactly a free Arabic coffee. They get a reward on their first visit instead of being told to come back later.
- One check-in per shop per day. "Day" is the calendar day in UAE time (UTC+4), taken from the server clock, not the phone.
- Only verified (or Made in Al Dhafra) shops can give check-ins. Public spots such as forts and beaches have no QR code and give no points.
- The region of a check-in comes from the shop's map pin, using the live list of places.

**Etihad Rail bonus.** Madinat Zayed and Liwa stations opened on 30 November 2026, and Al Mirfa, Al Dhannah and Al Sila follow on 30 December 2026. After a check-in, the result screen offers "Came by Etihad Rail today? +100 points". It opens a ticket with a ticking clock like the reward ticket; the shop looks at the visitor's train ticket for today and taps **Shop: ticket checked**. The rules allow one a day, for today only, and only at a shop where the visitor has a check-in today.

**Seasons and running out.** Most visitors come in the cool months, so points belong to a season: winter (October to April) or summer (May to September). Points can be spent until one month after their season ends: winter points until 31 May, summer points until 31 October. Rewards always spend the oldest points first. The Darb shows when the oldest points run out, and turns it into a warning ("150 points run out on 31 May. Use them on a reward before then!") in the last 45 days.

**Levels** follow every point ever earned. Spending points or points running out never lowers a level.

| Level | Arabic | From | Illustration |
| --- | --- | --- | --- |
| Guest | ضيف | 0 points | A traveller arriving at the oasis |
| Friend | رفيق | 300 points | Coffee poured for you |
| Family | من الأهل | 800 points | Around the fire at the tent |

At Family the progress bar is full and reads "You're family now". In the code the levels are still keyed `wanderer`, `explorer` and `ambassador`; only the wording changed.

**Region stamps.** There are eight, one per region: Liwa, Madinat Zayed, Ghayathi, Mirfa, Ruwais, Jebel Dhanna, Delma and Sila. A visitor has a region's stamp once they have checked in at least once at any shop whose map pin falls in that region. Stamps are worked out from check-ins plus the live list of places, so they appear on the Darb, the Home Darb card ("N of 8 stamps") and the check-in result.

**Rewards** spend from the balance: points earned this season and last, minus the cost of every reward already used. Above the list the Darb says how close the next one is ("30 more points for Arabic coffee on the house").

| Reward | Cost | Where |
| --- | --- | --- |
| Arabic coffee on the house | 100 points | A participating verified café |
| 15% off local crafts | 150 points | A participating verified workshop |
| A box of Liwa dates | 250 points | A participating verified date farm or shop |
| Money off a night at a desert camp | 500 points | A participating verified camp |

The costs are fixed in both the app (`src/lib/rewards.ts`) and the security rules, so a reward recorded at any other cost is refused. A used reward cannot be edited or deleted. Rewards used before December 2026 keep the cost they were recorded at.

**Worked example.** A family takes the train to Madinat Zayed, checks in at a date farm (50 + 50 new region = 100) and shows their ticket there (+100). In Liwa they check in at a bakery (100, new region) and a craft shop (50), and return to the date farm the next day (20): 370 points, level Friend, two stamps. They use the coffee and the box of dates (350): 20 points left, which they can use until 31 May.

## Data model (Firestore)

All data lives in Cloud Firestore in the `tatweer-8ce97` project. There are nine top-level collections and four subcollections. Timestamps are always the server's time (`serverTimestamp()`), and the rules check that. Public places and events are not in Firestore; they ship inside the app in `src/data/places.ts`.

| Path | One document per | Fields | Written by |
| --- | --- | --- | --- |
| `users/{uid}` | Account | `role` (visitor, vendor, admin; old accounts may have host), `display_name`, `lang` (en or ar at sign-up), `createdAt` | The user at sign-up; role switch; admin |
| `users/{uid}/checkins/{vendorId}_{day}` | Check-in at one shop on one day | `vendorId`, `vendorName`, `day` (UAE day number), `code` (the live QR code scanned), `createdAt` | The visitor, never edited |
| `vendor_photos/{uid}` | A shop's full photo | `data` (data URL, under 400,000 characters), `updatedAt` | The owner before verification, then admins |
| `vendor_changes/{uid}` | Edits to a verified shop waiting for review | `changes` (any of `name`, `name_ar`, `category`, `village`, `lat`, `lng`, `story`, `story_ar`, `whatsapp`, `thumb`, `photo`), `status` (`pending` or `declined`), `reason`, `createdAt` | The owner sends; an admin approves (copies the changes to the listing and deletes this) or declines |
| `users/{uid}/redemptions/{auto id}` | Reward used | `reward` (coffee, craft, dates or stay), `cost` (100, 150, 250 or 500; older ones may say craft at 200), `createdAt` | The visitor's phone, when the shop taps "reward handed over" |
| `users/{uid}/rail/{day}` | Etihad Rail bonus on one day | `vendorId` (the shop that checked the ticket), `day`, `createdAt` | The visitor's phone, when the shop taps "ticket checked" |
| `vendors/{uid}` | Shop listing (id is the vendor's account id) | `name`, `category` (dates, camel\_dairy, honey, sadu, food, experience, other), `village`, `lat`, `lng`, `story`, `whatsapp`, `verification_tier` (registered, verified, producer), `createdAt` | The vendor; tier by admin only |
| `vendors/{uid}/visits/{visitorUid}_{day}` | Visit by one visitor on one day | `visitor`, `day`, `createdAt` | The visitor, in the same batch as the check-in |
| `vendor_secrets/{uid}` | Shop's check-in code | `code` (20 random characters), `updatedAt` | The vendor (created on first dashboard visit; replaced by New code) |
| `verification_requests/{auto id}` | Verification request | `vendorId`, `vendorName`, `route`, `reference_text`, `status` (pending, verified, needs\_info, rejected), `createdAt`; on decision also `reason`, `reviewerId`, `decidedAt` | The vendor creates; admin decides |
| `posts/{auto id}` | Majlis post | `authorId`, `authorName`, `authorRole`, `type` (update, offer, event, question, tip), `body`, `place` (null or `{id, en, ar}`), `createdAt`, `hidden`, `pinned`, `official`; optional `editedAt`, `moderatedBy`, `moderatedAt` | The author; flags by admin |
| `post_limits/{uid}` | Member | `last` (time of their last post) | The member, with each new post |
| `reports/{postId}_{uid}` | Report by one person on one post | `postId`, `reporterId`, `reason` (spam, offensive, misleading, other), `createdAt` | Any signed-in member; deleted by admin when resolved |

**Design choices worth knowing**

- **Fixed document ids do the work of uniqueness checks.** A check-in's id is `<vendorId>_<day>`, so a second one the same day would overwrite an existing document, which the rules forbid. A report's id is `<postId>_<uid>`, so one person can report a post only once.
- **The "day" number** is `floor((now in ms + 4 hours) / 1 day)`, the same formula in the app and in the rules.
- **A vendor's listing id is their account id**, so ownership is a simple comparison.
- **The QR secret is kept apart** from the public listing, in `vendor_secrets`, so reading a verified shop never reveals its code.
- **Sorting happens in the app** (for example posts: pinned first, then newest) so no composite Firestore indexes are needed.
- **Device-only data:** saved places (`saved-places`), language (`lang`), theme (`theme`), the dismissed install card, and the time of the last post for the slow-down hint are kept in the browser's local storage, not in Firestore.

## Security rules in plain words

The app has no server code of its own. Every read and write goes straight from the phone to Firestore, and the rules in `app/firestore.rules` decide what is allowed. The app checks the same things first so it can show a friendly message, but the rules have the final say. 51 automated tests in `app/tests/rules.test.mjs` run them against the Firestore emulator (`npm run test:rules`, needs Java).

**The four big ideas**

1. Nobody can make themselves an admin. Admins are set by hand in the console.
2. Vendors cannot verify themselves. Only an admin can change `verification_tier`.
3. Anyone, even signed out, can read shops an admin has verified, and nothing else about vendors.
4. Visitors cannot fake stamps or points.

**Accounts (`users`)**

- You can read only your own profile (admins can read all).
- At sign-up you can create only your own profile, only with the fields role, display name, language and created time, and only as visitor or vendor.
- Afterwards you can change your name or language. Separately, you can switch your role between visitor and vendor (an old host account counts as visitor), but not to or from admin, not together with other changes, and not once you have a shop listing.
- Admins can change anything and delete profiles.

**Check-ins** are accepted only when all of these hold:

- You are writing to your own account, and your account is a visitor.
- The document has exactly the five fields vendor id, vendor name, day, code and created time. Extra fields such as "points" are refused.
- The shop is not you, is verified or Made in Al Dhafra, and the vendor name matches the real listing.
- The day equals today in UAE time by the server clock, the document id is `<vendorId>_<day>`, and the created time is the server time.
- The code equals the shop's current secret.
- Check-ins can never be edited or deleted, even by their owner. Only you and admins can read them.

**Visits** (the shop's copy) can be written only by the visitor themselves, only in the same batch as a new check-in for that shop and day, and never edited. Only the shop owner and admins can read them.

**Rewards used (`redemptions`)**: only you, only as a visitor, only the fields reward, cost and created time, and only at the real price: coffee 100, craft 200, stay 500. They cannot be undone.

**Shop listings (`vendors`)**

- Verified and Made in Al Dhafra listings are public. Registered ones are visible only to the owner and admins.
- A vendor account can create only its own listing, and it must start as registered.
- The owner can edit everything except the tier. Admins can edit anything. The owner or an admin can delete it.

**Shop QR secrets (`vendor_secrets`)**: only the shop owner and admins can read the code. Only the owner, as a vendor, can set it, with a code of at least 16 characters. It cannot be deleted.

**Verification requests**: a vendor can create a request only for themselves, only if they have a listing, and it must start as pending. Only the vendor and admins can read it. Only admins can decide or delete.

**Majlis posts**

- Visible posts are readable by everyone, including signed-out people. Hidden posts only by their author and admins.
- To post you must be signed in and post as yourself: the role and name on the post must match your profile. New posts can never start hidden, pinned or official.
- The type must be one of the five, Offer only for vendors and admins, the text 3 to 500 characters, and a linked place must be small and well-formed.
- The same write must stamp `post_limits` with the server time, and that stamp only moves forward if 30 seconds have passed since the last one. That is the slow-down.
- Authors can edit only the type, text and place (which marks it edited), and delete their own posts. Admins can change only hidden, pinned and official (recording who and when), and delete any post.

**Reports**: one per person per post (the id is fixed), only with a known reason, only for a post that exists. Only admins can read or delete them.

**Publishing the rules.** The automatic deploy updates the website only. When `firestore.rules` changes, someone must publish it by hand: paste it in the Firebase console (Firestore Database > Rules > Publish), or run `npx firebase-tools deploy --only firestore:rules --project tatweer-8ce97` from `app/`.

## Tech stack and architecture

Barza is a single-page React app that talks directly to Firebase. There is no custom backend: Firebase Authentication handles accounts, Cloud Firestore holds the data and enforces the rules, and Firebase Hosting serves the built files.

```mermaid
flowchart LR
  repo["GitHub repository<br/>main and pull requests"] --> actions["GitHub Actions<br/>build, then deploy"] --> hosting["Firebase Hosting<br/>live site, 7-day PR previews"]
  hosting -- serves the app --> phone["Phone or laptop browser (installable PWA)<br/>React app, service worker, Firestore cache"]
  phone -- sign in --> auth["Firebase Auth<br/>email and password"]
  phone <-- live data --> fs["Cloud Firestore<br/>security rules check every read and write<br/>(rules published by hand)"]
  tiles["Map tiles<br/>OpenStreetMap, Esri satellite"] -- loaded on demand --> phone
```

The browser loads the app from Firebase Hosting, signs in with Firebase Auth, and reads and writes Firestore directly; the security rules are the only gatekeeper. Code reaches Hosting only through GitHub Actions.

| Layer | Choice | Why |
| --- | --- | --- |
| UI | React 19 with React Router 7 | Eight routes inside one layout; all but Home are lazy-loaded |
| Language | TypeScript 6 | Types for places, roles, posts and tiers |
| Build | Vite 8 (Rolldown), split into `react`, `i18n` and app chunks | Redeploys only re-download app code |
| Accounts | Firebase Auth, Google or email and password | Kept in IndexedDB so people stay signed in |
| Data | Cloud Firestore with a persistent local cache (multi-tab) | Real-time updates everywhere; repeat visits are instant and data is readable offline |
| Maps | Leaflet with react-leaflet; OpenStreetMap tiles, Esri satellite in the location picker | Free, no API key |
| QR | `qrcode` to draw the shop's code, `html5-qrcode` to scan with the camera or from a photo | Both load only on the screens that need them |
| Languages | i18next with `en.json` and `ar.json` | Full Arabic and right-to-left |
| Font | Readex Pro (variable, self-hosted) | One typeface designed for Arabic and Latin |
| Styling | Plain CSS with design tokens in `index.css`, per-page CSS files | No UI framework, so the bundle stays small |
| PWA | `vite-plugin-pwa` (Workbox) | Install, offline shell, font and map-tile caching |
| Tests | `@firebase/rules-unit-testing` against the Firestore emulator | 93 security-rule tests |
| Lint | ESLint with the React hooks plugin | Catches hook mistakes |

**Code layout** (`app/`)

- `src/pages/`: Home, Explore, Passport (the Darb), Checkin, Community (the Majlis), Login (also the Account view), Vendor, Admin.
- `src/components/`: Layout, HomeSearch, PlacesMap, PlaceSheet, LocationPicker, ShopQr, RewardTicket, RoleSwitch, AdminVendors, InstallPrompt, Stepper, StampRow, Art and Illustrations (all SVG art), Landscape3D (loads the 3D hero), Icon, and `community/` (Composer, PostCard, ModerationQueue).
- `src/hooks/`: auth (AuthProvider, useAuth), live data (useCheckins, useRedemptions, useVendor, useRequests, useShopQr, useCommunity, useVendorPlaces), and device state (useSaved, useTheme, useOnline, useInstall, useMediaQuery, useTilt).
- `src/lib/`: Firebase and Firestore setup, account creation and error messages, check-in logic and points, community board logic, vendor-to-place mapping, search, distance and Arabic text normalising, formatting, theme and install helpers, and `desertScene.ts` (the WebGL hero scene).
- `src/data/places.ts`: the real public places and events with their sources and photo credits, the six categories, the eight regions and their centres.
- `src/i18n/`: language setup plus `en.json` and `ar.json`.
- `firestore.rules`, `firebase.json`, `.firebaserc`, `vite.config.ts`, `tests/`.

**How it stays fast**

- Signed-out visitors never download Firestore: the profile listener and the vendor list load it on demand.
- Leaflet (about 150 kB) loads only when a map is shown, and Explore preloads it when the browser is idle.
- The QR scanner and QR drawing libraries load only on the check-in and My shop screens.
- One shared Firestore listener feeds the place list to Home, Explore, the Darb, the Majlis and check-in. It stays open 30 seconds after the last screen leaves, so switching tabs never flashes the built-in list alone.
- Hashed assets are cached for a year; `index.html`, the manifest and the service worker are never cached, so a deploy shows up straight away.
- A small script in `index.html` sets the theme and text direction before the first paint, and a logo splash shows while the app loads.

## Deployment, previews and setup

Every merge to `main` goes live on [tatweer-8ce97.web.app](https://tatweer-8ce97.web.app/) automatically, every pull request gets its own preview link, and the security rules are the one thing published by hand.

| What | How | Where defined |
| --- | --- | --- |
| Live site | On every push to `main` (or a manual run), GitHub Actions installs, builds and deploys to the Firebase Hosting `live` channel | `.github/workflows/deploy.yml` |
| PR preview | On every pull request from a branch of this repository, the same build is deployed to a temporary preview channel that expires after 7 days; the Firebase bot comments the link on the PR | `.github/workflows/preview.yml` |
| Security rules | Published by hand: console (Firestore Database > Rules > Publish) or `npx firebase-tools deploy --only firestore:rules --project tatweer-8ce97` | `app/firestore.rules` |
| First admin | Set by hand: in the console open `users/<uid>` and set `role` to `admin` | `app/FIREBASE_SETUP.md` |

**What the workflows need** (set once in GitHub, Settings > Secrets and variables > Actions):

- Secret `FIREBASE_SERVICE_ACCOUNT`: the JSON key from Firebase Project settings > Service accounts.
- Six variables with the public web config: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`. These ship inside the app anyway, so they are variables, not secrets.
- If a deploy fails with a permission error, the `firebase-adminsdk` service account needs the Firebase Hosting Admin and API Keys Viewer roles in Google Cloud IAM.

Both workflows use Node 24 and `FirebaseExtended/action-hosting-deploy`. Hosting serves `app/dist`, rewrites every path to `index.html` so deep links like `/checkin?v=...` work, and sets the cache headers described above.

**Running it locally** (Node 20.19+ or 22.12+):

1. `cd app && npm install`
2. `cp .env.example .env.local` and paste the Firebase web config.
3. `npm run dev`. Add `-- --host` to open it on a phone on the same Wi-Fi (the camera needs https or localhost).
4. Optional: set `VITE_USE_EMULATORS=true` and run `npx firebase-tools emulators:start --only firestore,auth --project demo-aldhafra` to work without touching the real project.

| Script (in `app/`) | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm run test:rules` | Run the 93 security-rule tests in the emulator (needs Java) |

**Typical change, start to finish:** open a branch, push, check the preview link the bot posts on the PR, Squash and merge, and the live site updates a few minutes later. If the change touched `firestore.rules`, publish the rules too.

## Arabic, English and the voice guide

Every screen works fully in Arabic and English. The language chip in the top bar (or Account > Language) switches instantly; the choice is saved on the device and applied before the first paint, together with the page direction, so Arabic opens right-to-left with no flash. Each text has an Arabic version in `ar.json` written as Arabic, not translated word for word.

- **Right-to-left layout:** the whole layout mirrors, and arrow and chevron icons flip. The reward clock stays left-to-right so the time reads correctly.
- **Mixed text:** post bodies use automatic direction, so an Arabic post on an English screen (or the other way round) still reads correctly.
- **Numbers and dates** are formatted for `ar-AE` or `en-GB`: distances, event dates, "3 hours ago" in posts, and the reward ticket's date in UAE time.
- **Search** understands both scripts and ignores Arabic diacritics and common spelling variants.
- **One typeface,** Readex Pro, covers both scripts, so Arabic and English look like one family.
- **Place names** in the built-in list have both languages. Real vendors type one name and story, which shows the same in both languages for now.

**Voice guide** (`docs/voice-guide.md`). All wording follows one rule: write like a person from Liwa explaining the app to a visitor over coffee. Five rules: plain first, specific beats impressive, short, warm not gushing, honest. It names the local words the app uses and why:

| Word | Arabic | Used for |
| --- | --- | --- |
| Darb | الدرب | The visitor's stamp trail (was Passport) |
| Majlis | المجلس | The community board (was Board) |
| Guest, Friend, Family | ضيف، رفيق، من الأهل | Visitor levels (were Wanderer, Explorer, Ambassador) |
| Made in Al Dhafra | من خير الظفرة | Top vendor badge (was Al Dhafra Producer) |
| Reward ticket | تذكرة المكافأة | The screen shown at the counter (was Live reward pass) |

Plain words stay plain where that is clearer: Verified, Check in, Points, Explore, Vendor, Admin. The guide also lists words to avoid (discover, journey, unlock, seamless, authentic, perks and others), patterns to avoid such as tagline headers and em-dash flourishes, Arabic-specific advice (حيّاك الله, متجر for shop, سجّل زيارتك for check-in), and a five-question checklist for every new string.

## Install and offline

The app is a Progressive Web App: it can be installed to the home screen and opens full screen like a native app.

- **Install:** on Android and desktop Chrome, Home shows an "Install" button; on iPhone it explains "Tap Share, then Add to Home Screen". The card can be dismissed for good and hides once installed.
- **Manifest:** name "Barza | برزة", portrait, green theme colour, regular and maskable icons, and long-press shortcuts to Explore, Darb, Account and Vendor.
- **Offline:** the service worker keeps the app shell, so the app opens with no signal, and the banner "No signal. Pages you've already opened still work." appears. Firestore's local cache keeps data the visitor has already seen readable. Fonts are cached for a year and up to 400 OpenStreetMap tiles the visitor has viewed for 30 days, so the map still works in the desert.
- **Updates** install themselves in the background (auto update), and old caches are cleaned up.
- **Theme:** light ("Dunes and Sadu": sand background, green brand, gold accent) or dark (a night variant). It follows the phone's setting until the person picks one, and the browser bar colour changes with it.

## Built-in places and events

`src/data/places.ts` lists only real public places, hotels and events in Al Dhafra, checked in December 2026. Each one carries the link it was checked against (Visit Abu Dhabi, Abu Dhabi Media Office, Liwa Village, the hotel's own site and similar), shown as "Source: …" in the place sheet. Coordinates come from OpenStreetMap or the photo's GPS tag. There are no made-up businesses: food and crafts come only from verified vendors in Firestore.

| Category | Entries |
| --- | --- |
| Heritage | Mezairaa Fort, Dhafeer Fort, Al Jabbana (Yabbana) Fort, Delma Museum, Sir Bani Yas Church and Monastery |
| Nature | Moreeb Dune, Liwa Oasis, Sir Bani Yas Island, Mirfa Beach, Dalma Island, Al Sila Waterfront |
| Stay | Qasr Al Sarab, Aldhafra Resort (formerly Tilal Liwa), Western Hotel Ghayathi, Mirfa Hotel, Danat Jebel Dhanna Resort, Desert Islands Resort by Anantara |
| Events | Liwa International Festival 2027 and Liwa Village (11 Dec 2026 to 2 Jan 2027), with its falcon race, Nitro Circus, pigeon race, community run, Tal Moreeb car championship and New Year's Eve concert; the 20th Al Dhafra Festival's final cash rounds (12 to 19 Dec) and Al Romooz elite rounds (3 to 12 Jan 2027) |

- Events have a first day and, when they run longer, a last day. An event disappears from the app the day after its last day (UAE time), and "Happening soon" shows one that has already started under today's date.
- The Al Dhafra Festival hasn't published a venue for its final stages this season. They are pinned in Madinat Zayed, where last season's final stage was held, and the text says so.
- Twelve entries have a photo from Wikimedia Commons (CC BY, CC BY-SA or CC0), credited under the photo with a link to its Commons page. They load from Wikimedia at 500 px on cards and 960 px in the sheet, lazily. The rest show drawn scenes.
- While no vendor is verified, or Firestore cannot be reached, Explore and Home show these alone with the note "No local shops are verified yet." Once vendors are verified they appear alongside them.
- Nothing listed here has a QR code, so nobody can check in at them.
- When the season's events are over, add next season's with their dates and source, or the "Happening soon" section hides itself.

## Known limitations

| Area | Limitation | Effect |
| --- | --- | --- |
| QR check-in | The live code is accepted for about a minute after it appears, and the vendor's phone needs a roughly correct clock (the app corrects it from the server's time when online) | A photo forwarded within that minute still works once; old printed QR codes from before December 2026 no longer work |
| Rewards | "Reward handed over" is tapped on the visitor's phone, and nothing ties a reward to a specific shop | Relies on the shop checking the live clock; there is no vendor-side record of rewards given |
| Events | Events are typed into `src/data/places.ts` by hand from official announcements | They need updating each season; Ruwais has no listed place yet |
| Vendor language | Vendors type their own translations; nothing is translated automatically | A shop with only one language shows that language to everyone |
| Region of a vendor | Set to the nearest of eight region town centres | A shop near a border may land in the neighbouring region's stamp |
| Accounts | Email confirmation is needed only to post and to go live, not to collect stamps; the 18+ box is self-declared | Someone can still make several visitor accounts with different emails |
| Admins | Created by hand in the console; no admin management screen | Fine for a small team |
| Saved places | Kept on the device only | Lost on a new phone or after clearing the browser |
| Rules publishing | The deploy workflow does not publish Firestore rules | Rules must be published by hand after each change |
| Leftovers | `host` role still accepted in data and rules (treated as visitor); a few unused text keys from the old Passport preview | No visible effect |
| Photos | Twelve public places and events have a licensed Commons photo; others show drawn scenes. Vendor photos are stored in Firestore, up to about 300 KB each | More Commons photos can be added in `src/data/places.ts` |
| Tier wording | The top vendor tier reads "Made in Al Dhafra" on badges but "Made locally" in the vendor's own level tracker | Small wording mismatch |

## Roadmap

**Done**

- [x] Load listings from Firestore instead of sample data
- [x] Security rules in the repo, with 93 automated tests
- [x] QR check-in, region stamps and points
- [x] Automatic deploys to Firebase Hosting, with PR preview links
- [x] Rewards used at the shop with the reward ticket
- [x] Vendors set their location on a map, and can fix a wrong account type
- [x] Search on Home, local voice and wording, hand-drawn illustrations

**Next**

- [x] Rotating QR codes, so a photo of a shop's code stops working (checked by the security rules, no Cloud Functions needed)
- [x] Re-check a verified shop when its name or details change
- [x] Vendor names and stories in both Arabic and English
- [x] Email verification at sign-up
- [x] Real photos for places (vendor photos, and licensed photos of public places)
- [ ] UAE PASS as a verification route (listed in the form as pending integration)
