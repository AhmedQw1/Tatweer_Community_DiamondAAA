# Firebase setup: security rules and the first admin

Do these once per Firebase project. Everything happens in the [Firebase console](https://console.firebase.google.com).

## 1. Publish the security rules

1. Open your project, then **Build > Firestore Database > Rules**.
2. Delete everything in the editor.
3. Copy all of [`firestore.rules`](./firestore.rules) and paste it in.
4. Click **Publish**. It takes about a minute to apply.

What the rules do:

- Nobody can sign up as an admin or make themselves one. People can switch their own account between visitor and vendor (to fix a wrong sign-up choice), but not once they have a shop listing; an admin can change any role.
- A vendor's listing always starts as `registered`. Only an admin can raise it to `verified` or `producer`.
- Anyone, even signed out, can read verified vendors. Unverified listings are only visible to their owner and admins.
- Vendors can send a verification request for themselves only; only admins can approve, reject or ask for more info.
- People can read only their own profile.
- Check-ins can't be faked: each needs the shop's live QR code (it changes every 30 seconds and is checked with SHA-256 inside the rules, so no Cloud Functions are needed), the date comes from Google's clock (not the phone), only one check-in per place per day, and nobody can edit or delete one. Points are never stored, the app adds them up from the check-ins.
- A shop's secret QR code is only visible to that shop and admins.
- Using a reward records it under the visitor's account at the reward's real cost (100, 200 or 500 points), and it can't be undone.

- Once a shop is verified, its owner's edits go to `vendor_changes` and wait for an admin. Shop photos live in `vendor_photos`.
- Asking to be verified and posting on the board need a confirmed email address.

**Whenever `firestore.rules` changes, publish it again.** The automatic deploy only updates the website, not the rules. The latest change (mid-December 2026) added live QR codes, the review of changes to verified shops, shop photos and email confirmation. Publish the rules and the website together: the new website makes live codes the old rules don't accept, and the new rules refuse the old fixed codes.

Prefer the command line? From the `app` folder: `npx firebase-tools login`, then `npx firebase-tools deploy --only firestore:rules --project <your-project-id>`.

## 2. Make the first admin

The app can no longer create admins, so you set one by hand:

1. Sign up in the app with the account that should be admin (pick Visitor).
2. In the console, open **Build > Authentication > Users** and copy that account's **User UID**.
3. Open **Firestore Database > Data > users**, then the document whose ID is that UID.
4. Click the `role` field, change its value to `admin`, and click **Update**.
5. Reload the app. The account page now shows the admin area at `/admin`.

That admin can then approve vendors. To add more admins later, repeat steps 2 to 4.

## 3. See real vendors on Explore

1. Sign up in the app as a **Vendor** and fill in the shop profile.
2. On the vendor page, send a verification request.
3. Sign in as the admin, open `/admin`, and click **Verify** (on the **Requests** tab, or on the shop in the **Vendors** tab).
4. Open Explore. The vendor now appears in the list and on the map.

Until at least one vendor is verified, Explore shows the demo listings and the "sample listings" note. As soon as one is verified, the made-up shops disappear and only real vendors are listed, next to the public landmarks and nature spots.

An admin can also open **Admin > Vendors** and click **Remove verification** to take a shop off Explore again.

## 4. Try a check-in

1. Sign in as the verified vendor and open **My shop**. The live QR code is on that page; it changes every 30 seconds. Tap **Show full screen** for the counter.
2. On another phone, sign up as a **Visitor**, open **Passport** and tap **Scan a QR to check in**. Allow the camera.
3. Point it at the QR. The visitor gets a stamp and 50 points; the vendor's **Visitors** counter goes up straight away.
4. Scanning the same shop again the same day says "already checked in". Coming back another day gives 10 points.

Visitors can also scan the QR with their normal phone camera: it opens the app on the check-in page, and if they're signed out they sign in and land back on it.

A photo of the code stops working after about a minute. If the vendor's phone or account may have been in someone else's hands, they tap **New secret**.

The camera only works on a secure (https) address or on localhost. The live app at https://tatweer-8ce97.web.app is https, so it works there.

## 5. Try a reward

1. As the visitor, collect at least 100 points (for example two different shops, or one shop on several days).
2. Open **Passport > Rewards** and tap **Use reward**. A live pass with a ticking clock opens.
3. The vendor checks the clock is moving, gives the reward, and taps **Vendor: reward given**. The points are spent.

## 6. Turn on "Continue with Google"

1. **Build > Authentication > Sign-in method > Add new provider > Google**. Switch it on, pick a support email, click **Save**.
2. **Authentication > Settings > Authorized domains**: check that `tatweer-8ce97.web.app` and `tatweer-8ce97.firebaseapp.com` are listed (they are by default). Add any other domain the app runs on.
3. Optional but nicer: in the [Google Cloud console](https://console.cloud.google.com/apis/credentials/consent) for the same project, open **OAuth consent screen** (Branding) and set the app name and logo, so the Google window shows the app's name instead of `tatweer-8ce97.firebaseapp.com`.

Keep **Authentication > Settings > User account linking** on **Link accounts that use the same email** (the default). Then a person who signed up with a password and later taps Google on the same Gmail keeps one account with the same stamps and points. Google accounts count as email-confirmed straight away.

## 7. Make account emails look good and stay out of spam

All free, about 15 minutes, in **Authentication > Templates**:

1. **Send emails through a real Gmail account (biggest spam fix).** Default emails come from `noreply@tatweer-8ce97.firebaseapp.com`, a shared address that Gmail often files as spam, and Gmail turns off links in spam (that's why the link looked like plain text).
   - Make (or use) a team Gmail account. Turn on 2-Step Verification, then create an **App password** at https://myaccount.google.com/apppasswords.
   - In **Templates > SMTP settings**, switch it on: sender address = that Gmail, host `smtp.gmail.com`, port `587`, username = the full Gmail address, password = the app password, security mode **STARTTLS**. Save.
   - Gmail allows about 500 emails a day this way, which is plenty for the demo.
2. **Point the links at the app.** In any template, click the pencil, then **Customize action URL**, and enter `https://tatweer-8ce97.web.app/auth/action`. Links then open a page inside the app (in its own look, English or Arabic) that confirms the email or lets people pick a new password.
3. **Sender name and subject.** For each template set the sender name to the app's name and a clear subject, for example "Confirm your email for <app name>" and "Reset your <app name> password".
4. **Password reset body.** Firebase only lets you edit the body of this one template. Paste [`email-templates/password-reset.html`](./email-templates/password-reset.html): it has a big button and both English and Arabic.
5. **Public app name.** `%APP_NAME%` in the emails comes from the OAuth consent screen name (step 6.3). Set it there.

After this, send yourself a reset email and a confirmation email. If one still lands in spam, mark it **Not spam** once; Gmail learns quickly.

**Later, if you buy a domain** (about 40 AED a year, not needed for the hackathon): use **Templates > Customize domain** so mail comes from `noreply@yourdomain`, and add the TXT and CNAME records it shows. That gives the best delivery to every mail provider, not just Gmail.

## Testing locally with the emulators

You can run everything on your computer without touching the real project: add `VITE_USE_EMULATORS=true` to `.env.local`, run `npx firebase-tools emulators:start --only firestore,auth --project demo-aldhafra` in one terminal and `npm run dev` in another.

## Updating the live site

### By hand, from your computer

You need [Node.js](https://nodejs.org) (version 24 or newer). Then, in a terminal:

1. `git pull` in your copy of the repository, to get the latest `main`.
2. `cd app`
3. `npm install`
4. Make sure `app/.env.local` has your Firebase web config (copy `.env.example` and fill it in from **Project settings > General > Your apps**). Without it the site can't reach Firebase.
5. `npm run build`
6. `npx firebase-tools login` (first time only; a browser window opens to sign in with the Google account that owns the Firebase project).
7. `npx firebase-tools deploy --only hosting,firestore:rules --project tatweer-8ce97`

The last command prints the site address. It also publishes the security rules, so you don't need to paste them into the console.

### Automatically, on every merge to main

The workflow in `.github/workflows/deploy.yml` does steps 5 to 7 for you. Set it up once:

1. **Get a key for GitHub.** In the Firebase console, open **Project settings > Service accounts**, click **Generate new private key**, then **Generate key**. A `.json` file downloads. Treat it like a password.
2. **Give the key to GitHub.** In the GitHub repository, open **Settings > Secrets and variables > Actions**. On the **Secrets** tab click **New repository secret**. Name: `FIREBASE_SERVICE_ACCOUNT`. Value: open the `.json` file in a text editor, copy everything, paste. Click **Add secret**. You can then delete the file.
3. **Add the web config.** On the same page, open the **Variables** tab and add six variables with the same names and values as in your `.env.local`: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.
4. **Run it once now.** Open the **Actions** tab, choose **Deploy to Firebase Hosting**, and click **Run workflow**. After that it runs on every push to `main`.

The automatic deploy only updates the site. When `firestore.rules` changes, publish the rules by hand (step 7 above, or paste them in the console).

If the deploy step fails with a permission error: open [Google Cloud IAM](https://console.cloud.google.com/iam-admin/iam), pick your project, click the pencil next to the `firebase-adminsdk-...` account, and add the roles **Firebase Hosting Admin** and **API Keys Viewer**. Then run the workflow again.
