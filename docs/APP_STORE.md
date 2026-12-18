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
- **App Privacy** (data types, as submitted for 1.0): Contact Info *Email Address*, User Content *Gameplay Content*
  and Identifiers *User ID* (App Functionality, linked to the user); Identifiers *Device ID* and Usage Data *Product
  Interaction* (Analytics, not linked); Diagnostics *Crash Data* and *Other Diagnostic Data* (App Functionality, not
  linked). No tracking.
- **Age rating** (2025 questionnaire, gives **13+**): every in-app control and capability No; mature, medical and
  sexual themes None; *Cartoon or Fantasy Violence* Frequent; *Guns or Other Weapons* Frequent (fantasy swords);
  *Contests* Frequent; *Loot Boxes* Yes (Vault and chests, odds shown); simulated and real gambling None/No.
- **Availability:** every country except the 27 EU countries and China mainland (China needs a game licence and
  security filings). Trader status: not a trader.
- **Sign-in for the reviewer:** not required. Notes say sign-in is optional, and give gift code `APPREVIEW2026`
  (100 Vault Sigils, 10 uses, 60 days; created in the Supabase SQL Editor) so the reviewer can try the Vault, which
  otherwise says Sigils cannot be earned yet.
- Choose the build from TestFlight, then **Add for Review**, **Submit**.

## Player names: filter, reports, hiding (version 1.1)

Apple's guideline 1.2 covers apps that show what players write; here that is leaderboard and guild names.
Run `supabase/migrations/0012_moderation.sql` once in the Supabase SQL Editor (before the 1.1 build reaches
players). Reports arrive in the **name_reports** table (Supabase, Table Editor): look at it at least once a
day, as the terms promise to review reports within 24 hours. A name reported by 3 different players is
replaced automatically; to replace one yourself, edit the `name` in the `leaderboard` or `guilds` table.

## In-app purchases (version 1.1)

Sold only in the iPhone app (the website sells nothing), and only to signed-in players so purchases follow the
account. The game, server and app code are in the repository; these are your steps, once.

| Product ID | Type | Reference name | US price | Gives |
| --- | --- | --- | --- | --- |
| `sigils_50` | Consumable | Handful of Sigils | $1.99 | 50 Vault Sigils |
| `sigils_140` | Consumable | Pouch of Sigils | $4.99 | 140 Vault Sigils |
| `sigils_220` | Consumable | Chest of Sigils | $7.99 | 220 Vault Sigils |
| `sigils_450` | Consumable | Hoard of Sigils | $14.99 | 450 Vault Sigils |
| `sigils_950` | Consumable | Treasury of Sigils | $29.99 | 950 Vault Sigils |
| `starter_pack` | Non-Consumable | Starter Pack | $4.99 | 220 Sigils, 300 crystals, 1 Golden + 3 Silver Keys, Trailblazer trail |
| `supporter_pack` | Non-Consumable | Supporter Pack | $9.99 | +25% gold, double offline time, Founder title and border, forever |

The Product IDs must be typed exactly as above (they are in `src/content/storeProducts.ts` and the server).

### 1. Agreements, tax, bank (App Store Connect, Business)
Accept the **Paid Apps** agreement and fill in tax and bank information. Purchases cannot be tested or sold until it
says **Active**. Also apply for the **App Store Small Business Program** (15% commission).

### 2. Create the seven products (App Store Connect, the app, Monetization, In-App Purchases)
For each row: **+**, the type, Reference Name and Product ID from the table, **Create**. Then on its page: **Price
Schedule** (the US price; Apple fills in the rest), **Availability** (all countries the app is in), **App Store
Localization** English (U.S.) with the display name and a one-line description, a **Review screenshot** (any
screenshot of the Vault or Shop from the iPhone app is fine) and **Review notes**: "Sigils are spent in the Relic
Vault; odds are shown in the Vault." Save. Each must reach **Ready to Submit**.

### 3. The database (Supabase SQL Editor)
Run `supabase/migrations/0011_purchases.sql` once.

### 4. The two server functions (Supabase, Edge Functions)
**Deploy a new function**, **Via Editor**, name `apple-purchase`, replace the code with the whole of
`supabase/functions/apple-purchase/index.ts`, **Deploy**. Repeat with the name `apple-notifications` and
`supabase/functions/apple-notifications/index.ts`; then on that function's **Details** page switch **Enforce JWT
verification** (Verify JWT) **off** and save, because Apple calls it directly (every message is checked as signed by
Apple instead). No secrets are needed.

### 5. Refund notices (App Store Connect, the app, App Information, App Store Server Notifications)
Production Server URL and Sandbox Server URL: `https://<your project>.supabase.co/functions/v1/apple-notifications`,
**Version 2 Notifications**. Save.

### 6. A Sandbox tester (Users and Access, Sandbox, Test Accounts)
**+**, a name, an email address that is **not** an Apple Account already (for example a new Gmail alias), a password
and the United States. On the iPhone: Settings, App Store, **Sandbox Account** (at the bottom), sign in with it.
Purchases in TestFlight builds are free with it.

### 7. App Privacy
Add **Purchases → Purchase History**: App Functionality, linked to the user, no tracking. Publish.

### 8. Ship it
Build the app with version **1.1.0** (Actions, iPhone app, Run workflow, version `1.1.0`). Test buying, Restore
purchases and a refund-free re-launch on TestFlight with the Sandbox tester. Then create version 1.1 in App Store
Connect, pick the build, and under **In-App Purchases** add all seven products so they go to review with it.
