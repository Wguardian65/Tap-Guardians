# Publishing Tap Guardians on the App Store

The iPhone app is the web game built **into** a small native app with Capacitor (`ios-app/`), so it works offline,
vibrates on taps and big moments, and signs in with Apple or Google through iPhone's own sheets. It is built and
uploaded on GitHub's Macs (`.github/workflows/ios.yml`), free for this public repository, so **no Mac is needed**.

Unlike the Google Play version, the iPhone app carries its own copy of the game: a game update reaches iPhones only
when a new build is uploaded and released (the web and Google Play versions still update on every merge).

## 1. Join the Apple Developer Program (you)

1. Go to https://developer.apple.com/programs/enroll and sign in with your Apple Account (two-factor on).
2. Enrol as an **Individual** (or Organization with a D-U-N-S number) and pay 99 USD a year. Approval can take a day
   or two.
3. Note your **Team ID**: https://developer.apple.com/account, Membership details.

## 2. Register the app (you)

1. https://developer.apple.com/account/resources/identifiers/list, **+**, **App IDs**, **App**.
   - Description: Tap Guardians · Bundle ID: **Explicit**, `com.evravynstudios.tapguardians`
   - Capabilities: tick **Sign in with Apple** (leave it as a primary App ID). Register.
2. https://appstoreconnect.apple.com, **Apps**, **+**, **New App**: iOS, name *Tap Guardians*, primary language
   English (U.S.), the bundle ID above, SKU `tapguardians`, Full Access.

## 3. Create an App Store Connect API key (you)

The cloud build uses it to sign the app and upload it. It is a secret: it goes only into GitHub's secret settings.

1. App Store Connect, **Users and Access**, **Integrations**, **App Store Connect API**, **Team Keys**, **+**.
2. Name: GitHub builds · Access: **Admin** (needed for the build to create its own signing certificate).
3. Download the `.p8` file (only possible once) and note the **Key ID** and the **Issuer ID** shown above the list.

## 4. Add the secrets and variables to GitHub (you)

On GitHub: the repository, **Settings**, **Secrets and variables**, **Actions**.

**Secrets** tab, **New repository secret**, four times:

| Name | Value |
| --- | --- |
| `APPLE_TEAM_ID` | your Team ID (10 characters) |
| `ASC_KEY_ID` | the API key's Key ID |
| `ASC_ISSUER_ID` | the Issuer ID |
| `ASC_API_KEY` | the whole text of the `.p8` file, from `-----BEGIN PRIVATE KEY-----` to the END line |

**Variables** tab, **New repository variable**, twice (the same public values Vercel has; they are not secret):

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the publishable (anon) key |

Never paste these into a chat, an issue or the code. Claude doesn't need them.

## 5. Supabase settings for the app (you)

1. **Authentication, URL Configuration, Redirect URLs:** add
   `com.evravynstudios.tapguardians://auth-callback` (Google sign-in comes back to the app through it).
2. **Authentication, Sign In / Providers, Apple:** turn it on and put `com.evravynstudios.tapguardians` in
   **Client IDs**. For sign-in inside the iPhone app nothing else is needed (no secret key).

Google sign-in needs no change: it already works for the website.

## 6. Build and upload (you, one click)

GitHub, **Actions**, **iPhone app**, **Run workflow** (branch `main`), keep *upload* ticked, version `1.0.0`, **Run**.
It takes about 15 to 25 minutes. When it is green, the build appears in App Store Connect, **TestFlight**, after
Apple processes it (10 to 30 minutes more). If it fails, send Claude the link to the run.

Each run gets the next build number by itself. Change *version* only for a new App Store version (1.0.1, 1.1.0...).

## 7. Test on your iPhone with TestFlight (you)

1. App Store Connect, TestFlight: answer the export-compliance question if asked (the app uses no custom
   encryption; the build already says so).
2. **Internal Testing**, **+**, add yourself; install the **TestFlight** app on your iPhone and accept the invite.
3. Check: first launch, tapping (with vibration), sign in with Apple, sign in with Google, cloud save, the Arena,
   leaving the app and coming back, the offline launch (airplane mode after one normal launch).
4. To add friends with iPhones: **External Testing** (needs a short beta review by Apple, usually a day).

## 8. Submit for review (you; text is ready)

App Store Connect, the app, the **1.0** version page:

- **Screenshots:** 6.9-inch iPhone, from `Tap-Guardians-store-images.zip` (`app-store-1320x2868/`).
- **Promotional text, description, keywords, support URL:** from the *Tap Guardians store listing kit* doc.
  Support URL: https://tapguardians.vercel.app/privacy.html (it has the contact email).
- **Privacy policy URL:** https://tapguardians.vercel.app/privacy.html
- **App Privacy** (data types): Contact info, *Email address* (app functionality, linked to the user, only if they
  sign in); Identifiers, *User ID* (app functionality); Usage data, *Product interaction* (analytics, not linked);
  Diagnostics, *Crash data* and *Other diagnostic data* (not linked). No tracking.
- **Age rating:** answer *Infrequent/Mild Cartoon or Fantasy Violence*; no gambling with real money (the Vault uses
  in-game sigils only, with published odds); no unrestricted web access; no user-generated content beyond player
  names.
- **Sign-in for the reviewer:** not required (sign-in is optional); say so in App Review Information notes:
  "Sign-in is optional; the whole game can be played as a guest. Sign in with Apple and Google back up progress."
- Choose the build from TestFlight, then **Add for Review**, **Submit**.

## Before Vault Sigils are sold

Digital items sold in an iPhone app must use Apple's In-App Purchase. That is separate work, done before Vault
Sigils go on sale. Apple may also ask that deleting an account revokes the Sign in with Apple token; if a review
asks for it, that is a small server addition.
