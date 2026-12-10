# Al Dhafra voice guide

How every word in the app should sound, in English and Arabic. Read it before you add or change a string in `app/src/i18n/`.

## The short version

Write like a person from Liwa explaining the app to a visitor over coffee. Say what the thing is, what to do, and what happens next. Use the real names of real things: Khalas dates, the dallah, Moreeb Dune, Mirfa harbour. If a sentence could appear in any app in any country, rewrite it until it could only appear in this one.

## Five rules

1. **Plain first.** Clarity beats cleverness. A label should make sense to someone who has never opened the app. (Mailchimp: "it's always more important to be clear than entertaining.")
2. **Specific beats impressive.** "Arabic coffee on the house" beats "exclusive local perks". "Fresh Khalas dates, 20 AED a kilo" beats "authentic local produce".
3. **Short.** Front-load the point. One idea per sentence. Buttons are verbs: *Scan the code*, *List your shop*, *Open your Darb*.
4. **Warm, not gushing.** Welcome people the way a majlis does: a greeting, then you sit down. One warm word is enough. No exclamation marks except where a person would actually say one (*Enjoy!*, *بالعافية!*).
5. **Honest.** Only promise what the app does. If it only works for verified shops, say verified shops. If points are taken, say "we've taken the points".

## Local words we use

| Word | Where | Why |
| --- | --- | --- |
| **Darb** (الدرب) | The visitor's stamp collection (was *Passport*) | A darb is a path or trail. Your Darb is your trail across the eight regions. Always explained once nearby: "Your trail across Al Dhafra". |
| **Majlis** (المجلس) | The community board (was *Board*) | The majlis is where people sit, share news and ask questions. That is exactly what the board is for. |
| **Guest → Friend → Family** (ضيف → رفيق → من الأهل) | Visitor levels (were *Wanderer / Explorer / Ambassador*) | Follows how hospitality works here: you arrive as a guest, keep coming back as a friend, and end up as family. Top level: "You're family now". |
| **Made in Al Dhafra** (من خير الظفرة) | Top vendor badge (was *Al Dhafra Producer*) | Says what it means. The Arabic "from the bounty of Al Dhafra" is how people here talk about local produce. |
| **Reward ticket** (تذكرة المكافأة) | The screen shown at the counter (was *Live reward pass*) | A ticket is a thing you hand over. |
| Dallah, gahwa, rutab, Khalas, sadu, talli, ayyala, Nabati | Listings and examples | Real things visitors will see. Do not translate them away; add a few words of context if needed. |

Keep the plain words where plain is clearer: **Verified**, **Check in**, **Points**, **Explore**, **Vendor**, **Admin**. A trust badge must never be clever.

## AI tells to remove

These make copy sound machine-written or like an advert. If you see one, rewrite the sentence, do not just swap the word.

**Words:** discover, explore (as a slogan), journey, unlock, elevate, seamless, vibrant, curated, immersive, experience (as a noun for everything), embark, delve, tapestry, hidden gem, nestled, breathtaking, authentic, rich heritage, perks, empower, leverage, effortless, game-changer, "the local way", "stay connected", "like never before".

**Patterns:**

- **Tagline headers.** "Trust you can see", "From visitors to opportunity". A header should say what the section is: "How we check shops".
- **Triple adjectives and rule-of-three lists.** "Kind, local and true." Use the one or two words you actually mean.
- **Vague significance.** Sentences that end with "keeping you connected long after the season" or "celebrating the rich heritage of the region". Cut the ending.
- **Promotional scenery.** "Golden dunes", "breathtaking views", "ideal for evening walks". Describe what is there: "tall orange dunes around the palm villages".
- **Em-dash flourishes and colons used for drama.** Use a full stop instead.
- **Over-polished symmetry.** "Earn more, explore more, connect more." Nobody talks like that.
- **"Level up", "redeem", "perks".** Say what happens: "spend your points".

Sources: the Wikipedia "Signs of AI writing" guide (summarised by [TechCrunch](https://techcrunch.com/2025/11/20/the-best-guide-to-spotting-ai-writing-comes-from-wikipedia/)), the [Mailchimp content style guide](https://styleguide.mailchimp.com/voice-and-tone/), and the GOV.UK [words to avoid](https://www.gov.uk/guidance/style-guide/a-to-z) and [writing for GOV.UK](https://www.gov.uk/guidance/content-design/writing-for-gov-uk) guidance.

## Arabic

- Write the Arabic first as Arabic, not as a translation of the English. Read it aloud; if it sounds like a government form or a dubbed advert, rewrite it.
- Use clear Modern Standard Arabic with Emirati warmth where it fits: **حيّاك الله** instead of **أهلاً بعودتك**, **بالعافية** instead of **استمتع**, **تستاهل المشوار** for places worth the drive.
- A visit is a **زيارة**, not **حضور**. "تسجيل الحضور" sounds like school attendance; use "سجّل زيارتك".
- Use **متجر** for a vendor's shop everywhere (not محل, which clashes with محلي "local").
- Use Arabic names for places as locals write them: **تل مرعب**, **المرفأ**, **السلع**, **غياثي**.
- Put level and place names in «» when they sit inside a sentence so the grammar does not have to bend around them: «{{level}}».

## Before and after

| Where | Before | After |
| --- | --- | --- |
| Home headline | Discover Al Dhafra the local way | Visit the farms and family shops of Al Dhafra |
| Home intro | Meet verified local vendors, check in at the places you visit, and earn rewards that keep you connected long after the season. | Scan the code at each shop to collect a stamp. Collect enough and the shops give something back, like Arabic coffee on the house. |
| Featured section | Local favourites | Worth the drive |
| Trust section | Trust you can see | How we check shops |
| Sign-in | Sign in to continue your Al Dhafra journey. | Sign in to see your stamps and points. |
| Board rules | Keep it kind, local and true. | Be polite and only post what you know is true. |
| Install | Add it to your home screen for faster, full-screen access, even offline. | Add it to your home screen. It opens faster, and pages you've opened still work when the signal drops in the desert. |
| Falconry listing | Meet falcons and learn the art of Emirati falconry. | Hold a falcon on the glove and hear how falconers train them. |

## Checklist for a new string

- Could this sentence appear in any other app? Make it more specific.
- Is there a word from the "AI tells" list? Rewrite the sentence.
- Does a button start with a verb?
- Does the Arabic read naturally on its own, without the English beside it?
- Is it true for every user who will see it?
