# Publishing Tap Guardians on Google Play

Tap Guardians goes on Google Play as a **Trusted Web Activity (TWA)**: a small Android app that opens the live game
(https://tapguardians.vercel.app) full screen in Chrome, with no address bar. Nothing is rewritten:

- every merge to `main` updates the Play version too, with no new upload;
- Google sign-in, cloud saves, the Arena and everything else work exactly as on the web;
- a new upload is only needed to change the app's name, icon, package settings or Android version.

The web side is ready: the manifest has a maskable icon, screenshots and an id; a service worker (`public/sw.js`)
gives an offline screen and fast repeat launches; `vercel.json` serves `/.well-known/assetlinks.json` correctly.

## 1. Create the Google Play developer account (you)

1. Go to https://play.google.com/console/signup and sign in with the Google account that should own the game.
2. Choose **Personal** (or **Organization** if you have a registered business with a D-U-N-S number).
3. Pay the one-time 25 USD fee and finish identity verification (can take a few days).

> New personal accounts must run a **closed test with at least 12 testers for 14 days in a row** before the game
> can go to production. Start recruiting testers now (Gmail addresses of people with Android phones). Organization
> accounts don't have this rule.

## 2. Make the Android package with PWABuilder (you, about 10 minutes)

1. Open https://www.pwabuilder.com and enter `https://tapguardians.vercel.app`.
2. It should score the manifest, service worker and security as passing. Press **Package for stores**, then
   **Android**, then **Generate Package**. Use these options:
   - **Package ID:** `com.evravynstudios.tapguardians` (permanent: it can never change once published)
   - **App name:** Tap Guardians · **Launcher name:** Tap Guardians
   - **App version:** 1.0.0 · **Version code:** 1
   - **Display mode:** Standalone (or Fullscreen to hide the phone's status bar)
   - **Status bar / navigation bar / splash colours:** `#0b0812`
   - **Signing key:** *Create new* (fill in your name and "Evravyn Studios")
3. Download the zip. It contains `app-release-bundle.aab` (upload this), an APK for testing, a `signing.keystore`
   file and `signing-key-info.txt`.

> **Keep `signing.keystore` and `signing-key-info.txt` somewhere safe and private** (a password manager or a
> private cloud folder). You need them for every future update. Never put them in the repository or send them in
> a chat.

## 3. Create the app in Play Console (you)

1. **Create app:** name Tap Guardians, default language English (United States), **Game**, **Free**.
2. **Setup → App signing:** leave Play App Signing on (the default).
3. **Testing → Closed testing:** create a track, add your testers' emails (an email list), then **Create new
   release** and upload `app-release-bundle.aab`. Send testers the opt-in link.
4. **Setup → App signing:** copy the **SHA-256 certificate fingerprint** of the *App signing key certificate*
   (and the *Upload key certificate* too). Send both fingerprints to Claude. They are public, not secret.

## 4. Link the app to the website (Claude)

With the fingerprints, Claude adds `public/.well-known/assetlinks.json`:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "com.evravynstudios.tapguardians",
    "sha256_cert_fingerprints": ["<app signing key>", "<upload key>"]
  }
}]
```

Until this file is live, the app opens with a small Chrome address bar at the top. Once merged, the bar disappears
(reinstall the app, or clear Chrome's data, if it stays).

## 5. Store listing and policies (you; most text is ready)

- **Main store listing:** title, short and full description from the *Tap Guardians store listing kit* doc; icon
  512×512 (`public/icon-512-v2.png`); feature graphic and phone screenshots from `Tap-Guardians-store-images.zip`
  (`google-play/` folder).
- **Privacy policy URL:** https://tapguardians.vercel.app/privacy.html
- **App access:** "All functionality is available without special access" (sign-in is optional).
- **Ads:** No ads.
- **Content rating (IARC questionnaire):** fantasy violence (tapping monsters, no blood); users can interact
  (Arena opponents and guild/leaderboard names, no chat); randomized items (the Relic Vault, with published odds;
  no real-money purchases yet).
- **Target audience:** 13 and over (the privacy policy says the game is not directed at children under 13).
- **Data safety:**
  - *Personal info → Email address:* collected when a player signs in; for account management; optional.
  - *App activity → In-app actions:* collected (anonymous gameplay events) for analytics; not linked to identity.
  - *App info and performance → Crash logs, Diagnostics:* collected (script errors, problem reports).
  - *Device or other IDs:* a random id made on the device for analytics.
  - Data is encrypted in transit; players can delete their account in Settings (deletion URL: the privacy page's
    "Deleting your information" section). No data is shared with third parties or sold.

## 6. Go to production

After 14 days with 12 or more opted-in testers, **Apply for production** in Play Console, answer the questions,
then promote the closed-test release to Production.

## Later: selling Vault Sigils on Android

Google Play requires its own billing for digital items sold in a Play app. A TWA uses Play Billing through the
Digital Goods API and Payment Request in the web page. That is separate work for when Vault Sigils go on sale.
