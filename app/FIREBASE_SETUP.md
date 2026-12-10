# Firebase setup: security rules and the first admin

Do these once per Firebase project. Everything happens in the [Firebase console](https://console.firebase.google.com).

## 1. Publish the security rules

1. Open your project, then **Build > Firestore Database > Rules**.
2. Delete everything in the editor.
3. Copy all of [`firestore.rules`](./firestore.rules) and paste it in.
4. Click **Publish**. It takes about a minute to apply.

What the rules do:

- Nobody can sign up as an admin, and nobody can change their own role later.
- A vendor's listing always starts as `registered`. Only an admin can raise it to `verified` or `producer`.
- Anyone, even signed out, can read verified vendors. Unverified listings are only visible to their owner and admins.
- Vendors can send a verification request for themselves only; only admins can approve, reject or ask for more info.
- People can read only their own profile.

Prefer the command line? From the `app` folder: `npx firebase-tools login`, then `npx firebase-tools deploy --only firestore:rules --project <your-project-id>`.

## 2. Make the first admin

The app can no longer create admins, so you set one by hand:

1. Sign up in the app with the account that should be admin (pick any role, such as Visitor).
2. In the console, open **Build > Authentication > Users** and copy that account's **User UID**.
3. Open **Firestore Database > Data > users**, then the document whose ID is that UID.
4. Click the `role` field, change its value to `admin`, and click **Update**.
5. Reload the app. The account page now shows the admin area at `/admin`.

That admin can then approve vendors. To add more admins later, repeat steps 2 to 4.

## 3. See real vendors on Explore

1. Sign up in the app as a **Vendor** and fill in the shop profile.
2. On the vendor page, send a verification request.
3. Sign in as the admin, open `/admin`, and click **Approve**.
4. Open Explore. The vendor now appears in the list and on the map.

Until at least one vendor is verified, Explore shows the demo listings and the "sample listings" note.
