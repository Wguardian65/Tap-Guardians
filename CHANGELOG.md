# Changelog

All notable changes to Tap Guardians. Dates are in UTC.

## Unreleased — Polish pass (1.2)

From a crawl of every screen at 375x667 and 393x852 with an early, a mid and a late save.

- **Readable.** No interface text below 10 px (`--text-min`), except the word above the stage number. Boss timer and
  "until boss" have outlines for bright realms; the mana count sits inside its bar.
- **Easier to tap.** Larger tap areas for the info, close, back, x1/x5/x100, Learn, tab and Today buttons (`comfort.css`).
- **Battle screen.** The goal hides during a boss instead of sitting under the BOSS tag. Messages move below a boss's
  trick. "Tap the monster" shows only to someone who has never fought. The first-boss card waits for open pages to close.
- **Fury at 80 taps** (was 60, unreleased). It has a start burst, a warm glow at the screen edges and a countdown. Beating a
  trick reads "STAGGERED!" with a heavier hit. Fury, weak points, tricks and staggers have their own sounds, and vibrate
  in the iPhone app.
- **Real recordings play again.** The eight CC0 tracks had been left out of the build in 0.70.1 to save space, so the style
  fell back to generated music without saying so. They are back as MP3, about 8 MB, downloaded only when chosen on the web.
- **Journal.** Claim all for achievements; all five tabs fit; locked stories show dimmed art instead of an empty box.
- **Companions.** Teams show two rows and a "Show all" button, so companions are near the top again.
- **Words.** Waits of two days or more read "4d 15h"; dates read "January 7". Menu tiles, Arena names and the stat strip are
  no longer cut off. Settings no longer mentions a project file, and says "this phone" in the iPhone app.
- **Looks.** The Daily Rewards title, Companion Teams, Constellations and Login Calendar use the game's title font. The
  Christmas row shows the painted present. The Shop's event notice is one line.

## Unreleased — Third polish pass (1.2)

- **No more white-outs.** A boss arriving or falling used to fill the whole screen with solid cream for a moment. It is now a
  soft tint, at most about once a second, and off with Reduce effects.
- **Messages** wait under a boss's or realm's announcement instead of printing over its name.
- **Tower.** The BOSS badge no longer covers the floor line, the floor is no longer written twice, and a locked mode's button
  matches the rest of the game instead of being grey.
- **Arena.** The opening tip sits at the foot of the field instead of over the fighters. The result shows your league badge and
  a full-width button. Shop items have pictures. "1 win, 1 loss" instead of "1 wins, 1 losses".
- **Rift.** The Bestiary shows each boss, as a shadow until you meet it. The rules appear on the Play page only. The strip no
  longer cuts off "JACKPOT", and the Codex lines up in columns.
- **Arcade.** Rune Echo and Perfect Strike have painted backdrops, Meteor Dash has a gilded bowl, and Resume and Play again
  no longer look switched off.
- **Easier to see.** Bestiary shadows and titles still to earn stand out from their cards; Today's icons are brighter.
- **Smaller things.** "Erase everything" is red. The music track list matches the game. Corruption has its emblem. The key count
  hides at zero. A new companion shows what its first milestone gives instead of "+0%". Rebirth says "Defeat its Realm
  Guardian" at the gate instead of "0 stages to go".
- **Lighter start.** The Journal's special-monster pictures (about 1.5 MB, added in the second pass) load when that page opens.

## Unreleased — Second polish pass (1.2)

- **Art that was missing.** The six constellations show their paintings (they were asked for before the art list had
  loaded). Quests have a picture for their kind. Special monsters show as silhouettes, and in full once defeated. The
  Shop's Vault page previews four of its Guardians, and the closed Arena page has art.
- **Clearer icons.** Tab icons are larger and lit; menu, stat and filter icons are brighter; locks are a plain glyph, since
  the painted chest-lock could not be read at that size. Companions still to come are visible instead of black.
- **Tidier layouts.** Companion pictures and buttons line up at the top, with Evolve across the full width. Loadouts are
  centred, Rift totals sit under their numbers, Kept and Reset line up, Rebirth and Ascend buttons match, and auto-salvage
  uses the Settings switch. An empty strip in the Relic Vault is gone. "Best" and "Upgrade" no longer overlap in chests.
- **Health bar.** Damage just dealt is amber, so the number on top stays readable.
- **Small amounts.** Values from 0.05 to 1 show one decimal: a first companion hits for 0.7, not 0.
- "Coming up" no longer shows when every companion is recruited.

## Unreleased — Livelier fights (1.2)

The main climb only: the Tower, raids, World Boss, Arena and Rift play as before. Numbers are in `BALANCE.flow`.

- **Combo and Fury** (stage 3). The player's own taps build a combo worth up to 15% more tap damage. At 80 it becomes six
  seconds of Fury: 50% more tap damage and 25% more gold. It fades after 1.5 seconds without a tap. Auto-tap does not build it.
- **Weak points** (stage 4). A glowing spot appears every 6 to 10 seconds. Tapping it always crits, for 2.5 times the damage.
- **Elites** (stage 8). About one monster in 25 is Armored (half damage except on its weak point), Swift (flees after ten
  seconds) or Golden (ten times the gold). All pay more gold and may drop a key.
- **Realm boss tricks** (stage 10). Each of the 14 realm bosses has its own: a shield, helpers, rage, mending or a veil,
  answered with fast taps or a weak point hit. Beating it staggers the boss; otherwise it ends after five seconds.
- **Companion Teams.** Eleven pairs give a bonus while both stand on the battlefield, so who is shown now matters. The
  Companions tab lists them with a Use button. Every companion still fights, shown or not.
- **New quests.** Six daily and two weekly quests: weak points, Fury, parries, Elites, chests and the Arcade. A quest appears
  only once the player has reached its feature, and the day's board no longer depends on progress made that day.
- **Balance.** Ten simulated play styles, before and after: reaching stage 100 takes most of them 0 to 25% less time, about the
  same for idle players, and roughly half the time for the two slowest styles (no gear; no abilities or skill tree).
- `session_end` statistics add `furies`, `weak_points`, `tricks_beaten` and `tricks_missed`. The save gains the tips already
  shown and the stage each quest board began at, inside the unreleased version 45.

## Unreleased — A better first hour (1.2)

- **The tutorial teaches by doing.** Six lessons: tap, level up, hire a companion, beat the first boss, open the first
  chest, then the menu. Each moves on when the player has done it, shows live progress and pays a small reward: gold,
  gold, three Wooden Keys, 2 Realm Crystals (`BALANCE.firstSteps`). Rewards are paid once per save, even with the
  tutorial skipped. Closing the game part-way picks up at the next lesson. The old Guardian portrait and hide-menu
  steps are gone.
- **The menu opens step by step.** New players start with Today and the Journal; the Shop opens at stage 3, Bestiary 5,
  the seasonal event 6 (while one runs), Arcade 8, World Boss 12, Leaderboard 16, Guilds 20, Arena 60 and Corruption 100
  (`BALANCE.menuStages`), or all at the first Rebirth. Each opens with a message and a New tag until visited. Today
  lists only open places. Anyone who had already started playing keeps the whole menu.
- **Bigger first moments.** The first companion, first boss and first Rare-or-better item get a full-screen
  celebration that never blocks a tap.
- **A reason to come back.** Today shows what will be waiting: tomorrow's reward, the gold the team earns while away
  and the next place to open. Once a day, when a boss has the player stuck ten minutes or more into a visit, a message
  says it is a good place to rest and points there. The iPhone Reminders button moved into this card.
- **App Store rating.** Six seconds after a Rebirth the iPhone app asks Apple to show its rating prompt, at most once
  every 120 days. Needs a new app build; the website never asks.
- **Statistics tell players from tests.** Every event now carries `platform` (`ios`, `android`, `web_installed`, `web`)
  and `test`. See [`docs/ANALYTICS.md`](docs/ANALYTICS.md). `sign_in` records the real sign-in method instead of
  always `google`.
- **Save version 45** (first-time rewards and opened menu places). App builds made before it cannot read these saves, so
  release the website and the iPhone app close together.

## Unreleased — Events name themselves

- The menu tile and its picture, the claim message, Today, the iPhone reminder and the battlefield pop-ups follow whichever
  event is running, instead of always saying Christmas, present and Snowflakes. The Moonrise Festival (8 January 2027) is
  the first to need it. Saves are unchanged.

## Unreleased — Tighter database permissions

- `supabase/migrations/0014_function_access.sql` (run once in the Supabase SQL Editor): signed-out visitors can no longer
  call functions meant for signed-in players, and nobody can call internal helpers directly. That closes two gaps: a
  signed-in player could call the rate limiter to raise their own Rift limits, and a guild's raid could be read by
  anyone who had its id. Boards shown without signing in stay open. It also drops `board_score_ok`, which is not part of
  this game.

## Unreleased — App Store status check

- A read-only GitHub Action (*App Store check*, `scripts/check-app-store.mjs`) lists the latest builds, App Store versions,
  review submissions and the seven in-app purchases with their status. It changes nothing in App Store Connect.

## Unreleased — World Boss paintings

- The four World Bosses (Ruhvaal, Vaelkrath, Kharzul and Nhal'Zeroth) now have HD paintings of their own (`wb-worldeater`, `wb-archon`, `wb-obsidian`, `wb-nightmare`), built with the same monster pipeline as the Guild Raid bosses and Krampus.

## Unreleased — Privacy policy for 1.1

- The privacy policy mentions World Boss attacks (shown with your leaderboard name), explains that iPhone reminders are
  scheduled on the phone and send nothing anywhere, and points account deletion at Settings → Account.

## Unreleased — Today and menu polish

- **Today** opens with a progress ring (done / total) and how long until the new day, then groups the rows into
  Ready now, Coming up and Done today (finished rows shrink to a short checklist). Bigger, matching buttons; ready ones
  are gold. Weekly quests have their own icon. The World Boss row says Sign in when you are signed out.
- **Menu** in three short sections (Every day, Compete, Collect), three tiles to a row with Today as a wide row at the
  top and Corruption as a slim row at the bottom. The Daily reward tile is gone: the reward opens by itself once a
  day and is the first row on Today.

## Unreleased — Today, goals, World Boss weekends, reminders and more

- **Today** (first tile in the menu): everything that refreshes daily or weekly on one page with a Go button and a
  tick once done: daily reward, event present, daily and weekly quests, Arcade plays, Arena fights, Daily Rift,
  Guild Raid attempts and the World Boss. It also shows the weekend boost and the next goal.
- **Next goal**: a small banner under the realm name ("Next: The Tower opens · 7 stages to go") with a progress fill.
  Goals run from the Tower to Corruption (`src/content/goals.ts`); reaching one shows a toast with a button to go
  there. Tapping the banner opens Today.
- **Offline earnings from the start**: the Guardian keeps swinging while the game is closed (1 tap a second,
  `BALANCE.offline.guardianTapsPerSecond`), counted when it beats the companions' damage. A new player now comes back
  to some gold; later in the game the companions out-earn it, so nothing changes there.
- **After a boss wins**, one concrete next step with a button: learn an ability, recruit or level a companion (×N it
  can afford), level the Guardian, open chests, or Rebirth after three losses on the same stage
  (`src/simulation/advice.ts`).
- **Rebirth**: the Rebirth window opens with what you gain (skill points, damage, head start) and a verdict: keep
  climbing (and what stage N would pay), or "good time to Rebirth" once the run has stalled (no new best stage for 5
  minutes, or three boss losses in a row). The Skills tab glows when it is a good time.
- **28-day login calendar** under the daily week: every claim fills a square, missed days never reset it, days 7, 14
  and 21 add Realm Crystals and day 28 gives a Vault Guardian (Ascendant, then Primordial; 40 Vault Sigils once
  those are owned).
- **Weekend boosts**: double gold from monsters and double chest-key drop chances all Saturday and Sunday (UTC). A gold
  chip shows in the HUD while it runs.
- **Guardian stars**: each Guardian earns up to 5 stars, at 5k, 25k, 100k, 400k and 1.5M monsters defeated with it, and a
  duplicate Vault Guardian adds a star (Vault Sigils still come back too). Each star gives +2% gold while that
  Guardian fights; three or more stars light the card's frame.
- **World Boss weekends** (signed-in players; needs `supabase/migrations/0013_world_boss.sql`): every Saturday and
  Sunday (UTC) one boss has a single health bar for every player. 3 attacks a day, scored like Guild Raid attempts
  (no Raid Medals). Each tier the world clears pays everyone who attacked (Realm Crystals and a key) after the
  weekend. Four bosses rotate weekly, using painted late-game boss art. Top 10 attackers and your rank.
- **Reminders** (iPhone app, off until turned on in Settings → Gameplay or from Today): a notification when offline
  gold is full, the daily reward (and event present) is ready, Arcade energy is full, or the World Boss arrives.
  Scheduled on the phone (`@capacitor/local-notifications`), never between 22:00 and 08:00.
- **Realm stories**: a Stories tab in the Journal with one short story per realm, unlocked by defeating its Realm
  Guardian (a toast offers to read it). Pictures come from `public/assets/ui/stories/<realmId>.webp` when listed in
  its manifest; the realm backdrop until then.
- Save version 44: the calendar, Guardian stars, World Boss payments and the reminders setting.
- Styles in `src/ui/daily.css`.
- Fourteen painted realm story illustrations, one per realm, in `public/assets/ui/stories/<realmId>.webp`
  (1280×720, listed in that folder's `manifest.json`). Cursor image generation, Dec 2026; generated for
  this project, no third-party or Tap Titans material.

## Unreleased — Companions, Settings and Leaderboard redesign

- **Companions**: shorter cards. Stats are chips (level, damage per second, passive) with the next milestone under
  them, and the story line only shows before you recruit. Upgrade / Recruit is a bigger button at thumb height with
  On the field under it. Companions you cannot recruit yet are small dark silhouettes under "Coming up" (with who
  comes first) instead of 14 full cards.
- **Settings** in tabs: Account (cloud save, gift codes, progress, Save now) first, then Sound, Gameplay and More
  (tutorial, report a problem, reset, legal links). Sign-in buttons elsewhere open it on Account.
- **Leaderboard**: the top three stand on a podium (first in the middle) with their medals; your own row stays
  pinned at the bottom while you scroll. Report / Hide work on the podium too.
- **Arcade**: the four game cards show painted icons (Gem Rush, Meteor Dash, Rune Echo, Perfect Strike; Cursor art in
  `public/assets/ui/arcade/game-<id>.webp`) instead of drawn emblems; the drawn ones stay as a fallback.
- **Seasonal event** screen: the painted banner shows through the top of the card, with how many you have, the bar to
  the next reward and what it is. A Top prizes row shows the cosmetics and title of the track with their cost, a tick
  once won and a glow when ready. The reward track is a rail of round milestone nodes (lit once reached, green once
  claimed, the next one outlined) with a picture for each reward. The event monsters show their portraits.
- Fixed: the event's painted banner, the Tower's realm backdrop and the skill-tree backgrounds never showed (their
  addresses were read relative to the stylesheet, not the page).
- Sign-in hints (Leaderboard, Tower race, Guilds, gift codes) no longer say "Google" only: the iPhone app also has
  Sign in with Apple.
- Styles in `src/ui/redesign.css`.

## Unreleased — Every purchase in the Shop's Offers tab

- The Shop's Offers tab (iPhone app) lists all seven products: the Starter Pack, the Supporter Pack and the five Vault
  Sigil packs (still sold in the Relic Vault too). TestFlight showed only the Supporter Pack there, so the Sigils
  were hard to find.
- The Starter Pack is always listed; before stage 25 it is greyed out with "Unlocks at stage 25" instead of hidden.

## Unreleased — Last missing art: 15 title emblems and the Champion's Laurel

- The 15 Journal titles that showed a plain grey square now have painted emblems (Raidbreaker, The Awakener,
  Soulforged, the five Gladiator titles, Guardian Collector, Keeper of Legends, Master of Guardians, Founder, Keeper of
  the Vault, Frostfall Hero, Moonrise Hero). Every title in the game is now painted.
- The Champion's Laurel (Arena season border) has its painted card art like the other borders.
- A search of every content list against the art on disk (monsters, bosses, Guardians, companions, gear, trails,
  auras, borders, icons, Rift, Tower, Arena, Arcade, Shop, season, Journal) found nothing else missing.

## Unreleased — Shop and Journal redesign

- **Shop** in tabs: Offers (iPhone app), Exchange, Vault, Looks and Exclusive, under a wallet bar with Realm
  Crystals and Vault Sigils. Rows are a picture, a name, one line of text and a single action; prices are buttons
  with a crystal icon, and the repeated "Not enough Realm Crystals" line is gone (the price greys out instead).
  Trails show Buy until owned, then Equip. Exclusive cosmetics list the earned ones first and dim the rest with how
  to win them, without a dead Wear button. The Vault is a card with the vault door art.
- **Journal** in tabs: Quests, Achievements, Collection and Titles, with a red dot on a tab with something to claim.
  Cards are about half as tall: name and a crystal reward chip, one line of text, the progress bar with its count.
  The Claim button only appears when there is something to claim (no more greyed "In progress" buttons).
  Achievements are one card per family showing the current tier and I/II/III pips; ready ones come first.
  Titles and special monsters are compact tiles, earned first.
- Styles live in `src/ui/shopJournal.css`.

## Unreleased — Purchase rows: pictures and a clearer Restore

- The Supporter Pack, Starter Pack and Vault Sigil rows (iPhone app) showed a plain white circle. They now show the
  Founder Border, the Trailblazer trail and a Vault Sigil.
- **Restore purchases** writes its result under the button (and in a toast): everything restored, nothing found for
  this Apple Account, or why it failed. It gives up after 30 seconds instead of waiting forever. TestFlight showed
  that a tap seemed to do nothing.

## Unreleased — Name filter, Report and Hide player (App Store guideline 1.2)

- Leaderboard and guild names are checked for slurs and profanity (also spelled with digits, symbols,
  separators or repeated letters) in the game and again by the database on every save
  (`supabase/migrations/0012_moderation.sql`, run once in the Supabase SQL Editor). Existing names that fail
  the check are replaced by a neutral one when the file is run.
- Other players' rows on the Leaderboard and open guilds have a **⋯** button: **Report name**, and for players
  **Hide player** / **Show player**. When 3 different players report the same name it is replaced at once;
  every report is kept in the `name_reports` table for the developer. Hidden players show as "Hidden player"
  on this device and their Arena teams are left out.
- The terms of service say there is no tolerance for objectionable names or abusive players and explain how to
  report and hide.

## Unreleased — Privacy policy: Apple sign-in

- The privacy policy now covers the iPhone app and Sign in with Apple (account id, email or Hide My Email relay
  address) and says Apple and Google sign-ins are separate accounts.
- `docs/APP_STORE.md` records the App Privacy, age rating (13+), availability and reviewer gift code actually
  submitted for 1.0.

## Unreleased — Sign-in buttons and Google account choice

- The **Continue with Apple** and **Continue with Google** buttons were painted the game's dark button colour (the
  button polish stylesheet loads later and won), which left the Google label nearly invisible and the Apple button
  off Apple's style. They are black (Apple) and white (Google) again.
- Google sign-in always shows Google's account picker (`prompt=select_account`), so a player with several Google
  accounts, or who just signed out, can choose which one instead of being signed straight back into the last one.
- iPhone app: Google sign-in no longer reloads the game over and over. iOS hands the app its last opening link again
  after every reload, so the game signed in from the same link each time; a returning link is now used once (only
  a fingerprint is kept, never the tokens). This also stops a later sign-out being undone by that old link.
- In the iPhone app, a line under the buttons says Apple and Google are separate accounts with separate cloud saves
  (TestFlight showed that signing in with Apple, especially with Hide My Email, makes a new account).

## Unreleased — iPhone app sign-in fix

- TestFlight build 10 had no sign-in ("Progress is saved locally"): the iPhone build received empty Supabase values,
  so cloud features were off. The workflow now also reads them from repository secrets, and a TestFlight upload stops
  with a clear error if either is still empty, instead of shipping an app without sign-in.
- `scripts/check-cloud-env.mjs` checks the values with the same rule as the game (a bare `https://<project>.supabase.co`
  address and a publishable key) and says what is wrong without printing them; the iPhone build runs it first.

## Unreleased — Moonrise Festival

- New event, **Moonrise Festival**, 8 January to 21 February 2027 (UTC), straight after Frostfall Christmas: a
  new-year festival of paper lanterns and fireworks. Its currency is **Lanterns**. Festival monsters (Lantern Wisp,
  Firecracker Imp, Paper Dragon, Jade Lion) replace some ordinary monsters, and the **Moon Dragon** sometimes takes a
  boss stage. A daily **Lucky Envelope** replaces the present. The 12-step track (to 1,250 Lanterns) pays crystals,
  keys, the **Firework Arc** slash trail, the **Moonrise Border**, the **Moonrise Aura** and the title Moonrise Hero.
  Paper lanterns drift up the battlefield while it runs, and the event screen turns red and gold.
- Events are now described entirely by their entry in `src/content/seasons.ts`: what the monsters and the daily gift
  are called, the boss toast, the painted art ids, the currency icon and the weather (snow or lanterns). The event
  screen, hub tile, toasts and battlefield no longer assume Christmas.
- All of it is painted (Cursor, Dec 2026; see ASSETS.md "Moonrise Festival"): the five monsters, the banner,
  Lantern and Lucky Envelope icons, the Firework Arc trail, the Moonrise Aura and the Moonrise Border. The drawn
  icons, CSS border and stand-in monsters stay as fallbacks.

## Unreleased — Rebirths multiply

- Rebirth damage now **multiplies** everything instead of adding to other damage bonuses. It is the larger of two
  curves: the old +55% a Rebirth (x1.55, x2.1, x2.65 ... for the first Rebirths) and x1.2 compounding, which takes
  over at about 11 Rebirths (x38 at 20, about x240 at 30). Early Rebirths are never weaker than before; later ones
  keep mattering where monster health grows 14% a stage. Ascension still resets the count with the Rebirths. The
  Rebirth dialog shows the multiplier now and after the Rebirth.
- Balance check (30 simulated days, 4 player types, `scripts/balance/sim100.ts`): never slower on day 1, and by day
  29 the minimal player is 10% deeper, the no-gear player 35%, the companions player 3%, the casual player about the
  same.
- Balance script fix: bots decided to Rebirth by time since their best-ever stage improved, so right after a Rebirth
  they Rebirthed again before the new run climbed back. That produced weeks-long "walls" in long simulations that real
  players would not hit. They now Rebirth when the current run stops climbing.
## Unreleased — Arena friends

- Save players as Arena friends (up to 30): type a friend's code and tap **Add friend**, or tap **Add friend** on a
  fight against a real player in your match history. The list shows each friend's Guardian, rating and league
  (refreshed whenever the Arena opens online), with **Challenge** and **Remove** (tap twice to confirm).
- Match history fights against real players have **Rematch**, a practice challenge against the same team.
- Friends are part of the save, so they follow a signed-in player to other devices. Save version 41; older saves
  start with no friends. A challenge against a friend refreshes their rating in the list.

## Unreleased — Phone touch sweep and new-player polish

- A sweep of every screen, tab, dialog, the hub menu, the Rift and the Arena with a simulated phone touchscreen found
  no more blocked scrolling and nothing drawn over open screens. It did find buttons only 14 to 25px tall ("Play"
  and milestone claims on Guardians, Equipment filters and loadout saves, Change Guardian, Floor 1 in the Tower,
  the Rift tabs, Arena Auto-cast). On touch screens they now have an invisible hit area about 40px tall; they look
  the same. The volume sliders are easier to grab too.
- Fewer toasts for new players (a five-minute phone playtest went from 26 to 14). Routine news is announced the
  first time or few, which teaches it, and then left to the menu dots and badges: new Bestiary pages after the
  first three, Bestiary ranks after the first, Wooden to Silver keys after the first (Golden and up still
  announce). Achievements and quests ready to claim are gathered into one toast, at most every 45 seconds after the
  first.
- Launch analytics: `starter_picked`, `tutorial_step` and `tutorial_done` (finished or skipped, at which step, how
  long), and a new player's first companion, ability, chest, boss win, boss loss and Rebirth (`first_*`, with
  minutes since the device first played). Players already past stage 25 send no `first_*` events.

## Unreleased — iPhone app

- `ios-app/`: the iPhone app, the web game built into a Capacitor 8.5 shell (works offline, no address bar). Built and
  uploaded to TestFlight on GitHub's Macs by `.github/workflows/ios.yml`; pull requests that touch the app get a
  Simulator build to prove it compiles. Steps for the Apple account, API key, secrets, Supabase and review are in
  `docs/APP_STORE.md`.
- In the app only: **Continue with Apple** (Apple's own sign-in sheet, traded with Supabase), Google sign-in in the
  system browser sheet returning to the app (Google refuses sign-in inside an app's web view), vibration on taps,
  crits, bosses, Rebirths, Vault spins and Arena results, with a **Vibration** switch in Settings. A finished
  sign-in saves and reloads once so everything starts signed in. The web game is unchanged; it reaches the phone
  through `window.__tgNative` (`src/platform/native.ts`), set by the app's own script.
- Sign-in problems now always show under the buttons (the note was only shown with email sign-in).
- The app icon is a 1024 px repaint of the Tap Guardians badge (`ios-app/assets/icon-only.png`); Xcode's sizes are
  made from it at build time.
## Unreleased — Fixes: Arena scrolling, parry button

- The Arena hall and its team picker scroll by touch again on phones. The game blocks touch dragging outside areas
  marked scrollable (so fast tapping never moves the page), and neither was marked; a mouse wheel still worked,
  which hid it in desktop tests.
- The boss's Parry button (and the Stagger tag) no longer draw over open screens such as the Tower, Guardians or
  Shop; they stay above the battlefield only.

## Unreleased — Google Play ready

- The game can be packaged for Google Play as a Trusted Web Activity (the live site in a full-screen Android app).
  Steps for the Play Console, PWABuilder, the store listing and the Data safety form are in `docs/GOOGLE_PLAY.md`.
- The web app manifest has an id, a longer description, categories, a maskable icon (`icon-maskable-512.png`, fits
  Android's round and squircle crops) and three phone screenshots, which also show in the browser's install prompt.
- A service worker (`public/sw.js`), on the live site and previews only: pages always come from the network so
  releases show up on the next launch; files under `/assets/` are served from the cache and refreshed in the
  background, so repeat launches are faster and a game that has loaded once can start offline. Other pages show a
  new offline screen (`offline.html`). Supabase, Google sign-in and analytics are never cached.
- `vercel.json` serves `sw.js` uncached and `/.well-known/assetlinks.json` (added once Play Console gives the
  signing fingerprints) as JSON.
## Unreleased — Launch checklist fixes

- The Relic Vault shows its odds under the packs, before any spin: each rarity's chance per spin (Absolute 7%,
  Eternal 17%, Primordial 28%, Ascendant 48%), and when opened, every Guardian's own chance, the duplicate payback
  and a note that the odds never change. They are worked out from the same weights the spins use
  (`src/content/vaultOdds.ts`), and a test checks them against 40,000 simulated spins.
- Privacy policy: covers the online Arena (your posted team, rating and season, who can see them, and what the
  challenge code is), lists Arena teams among what deleting your cloud account erases, and gives a contact email,
  evravynstudios@gmail.com.
- Terms: a section on the Arena (posted teams, monthly seasons, in-game rewards only, ratings may be adjusted or
  reset), Arena ratings in the fair-play rules, and the same contact email.

## Unreleased — More Arena content

- Arena shop: three Arena-only rewards, each bought once. The title "The Gladiator" (300 tokens), Champion's Edge, a
  crimson-gold weapon trail (1000), and Colosseum Aura, an amber ring of embers and laurel leaves round your Guardian
  (1200). Both are painted (`assets/fx/cosmetics/champions-edge.webp`, `colosseum-aura.webp`), with the drawn ring
  and tinted slash kept as fallbacks.
- Challenges: fight one chosen player's posted team as practice, with no rating change, no tokens and no daily fight
  used. Tap Challenge next to anyone on the season board, or type a friend's 8-character code. Signed-in players see
  their own code in the hall, with a Copy button. Needs `supabase/migrations/0010_arena_challenges.sql`, which adds
  `arena_team(code)` and returns account ids on the season board; until it is run, the board has no Challenge
  buttons and a code finds no team.
- Match history: the hall lists your last fights (up to 20 kept, 10 shown), with result, opponent, their Guardian,
  difficulty or Challenge, rating change and how long ago, plus a won/lost count. Save version 40 adds it; older
  saves start with an empty history.

## Unreleased — Arena effects

- The Arena battlefield has painted effects in each fighter's own colour: arrows streak and magic bolts fly as
  glowing orbs, melee hits land a painted slash, shots burst into sparks, critical hits and ultimates add a ring and
  shards, burns give off embers, ultimates raise a pillar of light with a ring at the caster's feet, heals rise as
  green sparkles, shields show a bubble, stuns circle stars round the head, drains pull purple motes, a revive drops
  a golden pillar, taunts pulse red and the fallen leave a puff of dust. "Reduce effects" keeps the essentials and
  drops the particles. The plain CSS shot dots are gone.
- Aurelion, Veyra and Malachar have attack poses (wind-up, strike, impact, recover) like the other companions, in
  the Arena and on the main battlefield.

## Unreleased — Full test pass

- Arena auto-cast is now on by default (the button still switches it off, and the choice is remembered). A test pass
  found that a player who taps but never taps a glowing ally loses almost every Easy fight; with auto-cast on, the
  same team wins nearly all of them. The opening prompt says auto-cast is on and how to time ultimates yourself.
- Full test pass on main: typecheck and all 66 unit test files clean; browser checks of the new-player flow, every
  menu and tab, the Guardians page and collection claim, Relic Vault, a full Arena fight to its result, a Tower climb
  (floors 1 to 29), a Rift Run, daily reward, Arcade and three hours of offline earnings, with no script errors.

## Unreleased — The Arena as a real battlefield

- Arena fights now play out on the arena floor instead of as cards: every fighter's own painting stands on the field,
  the other team at the top and yours at the bottom (nearer, a little larger), each in two ranks of two with the
  front ranks facing each other across the sand; everyone faces inward and turns toward whoever they attack. A top
  bar shows each team's health with the clock between them. Melee fighters run in
  and strike with their painted attack poses (wind-up, strike, impact, recover), ranged and magic fighters lean
  into their shots, hits flash and knock back, the fallen keel over, a ready ultimate glows at the fighter's feet
  with a "Tap!" badge, and casting lights the fighter up. Health and energy bars float over each fighter's head;
  tapping a glowing ally still casts, and tapping anywhere still charges. Replays use the same battlefield.
- Fights rotate between three painted battlefields: Sky Citadel, Ember Pit and Moonlit Grove Ring (`ui/arena/arena-floor-*.webp`). A replay shows the same battlefield as the fight.
## Unreleased — First ten minutes

- The tutorial card sits a little lower, so a new player can see the monster's health bar and the count to the first
  boss while it is open (taps still pass through it to the monster).
- Faster first load: the Relic Vault no longer downloads its twelve Guardians' paintings (about 2.3 MB) when the game
  starts; they load the first time the Vault opens. A new player's first load now fetches only the three starters.
- Checked the first 15 minutes with a simulated new player: first boss at 40-60 seconds, first companion in under
  two minutes, stage 21-36 by ten minutes depending on tap speed. No balance changes needed.

## Unreleased — Playtest fixes (portraits)

- Fixed: the hero portrait of 11 Guardians (the three starters, Grave Reaper, Duskwind Ranger, Ironfist Monk, Ashfang
  Rogue, Tidecaller Lancer, Aurora Priestess, Bloodmoon Berserker, Solar Seraph and Voidbound) showed only a corner of
  the face. Building the 28 new Guardians had rewritten the list of painted-body frames from the art folder alone, and
  those older sheets are no longer kept there. The list is restored, the build script now keeps existing entries,
  and a test checks every Guardian's frame against its atlas.
- The portrait crops of the 28 new Guardians (and Tidecaller Lancer, Solar Seraph and Phoenix Sovereign) are now
  centred on their faces, placed from each painting's outline rather than guessed.
- Playtest pass from a new save through the Arena, Tower, Relic Vault, Corruption and every menu: no script errors;
  the other screens worked as expected.

## Unreleased — Arena online opponents and seasons

- **Real players' teams in the Arena.** Signed-in players post their Arena team and rating; the Easy, Fair and
  Hard offers use other players' saved teams when any are in that slot's rating band (tagged "Player"), and bots
  otherwise. The saved team is played by the Arena AI at the slot's difficulty, so fights stay instant and work at
  any time. Easy never offers a team with more stars than yours. Each attack counts on the defender's season record
  ("your team has held 3 of 5 attacks"). Offline, signed out, or before the server is set up, the Arena works
  exactly as before with bots. Needs `supabase/migrations/0009_arena.sql` run once in the Supabase SQL Editor.
  Client-reported like the other boards, so not cheat-proof; the server checks shapes and rate-limits writes.
- **Season board** in the Arena hall (online): this season's top ten by rating and your place.
- **Arena seasons** (calendar months, UTC; works offline): at the end of a season with at least one fight, the
  best league reached pays 40/80/150/250/400/600 tokens (Bronze to Mythic), Gold and up add a title (Gold,
  Platinum, Diamond or Mythic Gladiator), Diamond and up add the new **Champion's Laurel** border, and the rating
  moves halfway back to 1000. Each week with a fight pays 10–90 tokens by the week's best league. A note in the
  hall shows each payout once.
- Save version 39 (season, week and past seasons).

## Unreleased — Guardian collection rewards and Arena kits on the Guardians page

- **Collection milestones** at the top of the Guardians page: owning 10, 20, 30, 40 and 50 Guardians pays 5, 10,
  15, 20 and 40 Realm Crystals once each (claimed by tapping). 20 adds the title Guardian Collector, 40 Keeper of
  Legends, and 50 Master of Guardians plus the new **Pantheon Border** (an animated rainbow-gold portrait frame).
- Every Guardian card shows its Arena role and ultimate; tapping it opens the full passive and ultimate, so
  players can pick a Guardian for the Arena before switching.
- Save version 38 (claimed milestones).

## Unreleased — A kit for every Guardian

- **All 50 Guardians have their own Arena kit**: a role, a named passive and a named ultimate, in place of one kit
  per weapon. Gladiators taunt and send back damage, the Rift Guardians drain and silence, the Vault's Celestial
  Valkyrie brings fallen allies back, Bonechoir Cantor and Aurora Priestess heal, and so on.
- Kits are data (`src/content/guardianKits.ts`) built from shared effects (hits with burns, stuns, weakening, lifesteal
  and execute; shields, heals, buffs, taunts, energy drain and silence, team energy, revive; passives such as
  every-Nth-attack effects, regeneration, auras, thorns, rage and surviving a killing blow). The kit sheet's text is
  written from the same data, so it always matches the numbers.
- Balanced by a new mirror-match sweep (`scripts/balance/guardianKits.ts`): with the same companions on both sides,
  every Guardian wins 44–54% of 60,000 fights. Companion and synergy win rates stay as close as before, and a
  player who never taps still wins 69–85% of Easy fights.
- Save version 37: a saved best-win replay is cleared, because it was recorded with the old kits and would play
  out differently.

## Unreleased — Guardians from every mode

- **28 new Guardians, 50 in all**, spread across the whole game so every mode has its own. Still 3 starters to
  pick from, then:
  - Campaign: Skyreach Huntress (stage 500), Obsidian Oracle (stage 1000), Dragonspine Lancer (6 Rebirths),
    Eclipse Paladin (10 Rebirths), Kingslayer Huntress (1000 bosses).
  - Arena, all gladiator-styled: Crimson Gladiator (Silver), Sandstorm Sharpshooter (Gold), Bladedancer
    Gladiatrix (Platinum), Colossus Battlemage (Diamond), Undying Champion (Mythic).
  - Towers: Spirewatch Archer (Normal floor 50), Ironspire Halberdier (Hard floor 75), Clockwork Arbalist
    (Mythic floor 50), Stormspire Archon (clear the Mythic Tower).
  - Rift Runs: Riftwalker Seer (stage 50), Shardlance Reaver (win a run), Paradox Duelist (win 10 runs), Voidstep
    Stalker (win at Heat 5), Fracture Witch (win at Heat 10).
  - Corruption: Starweaver Sage (5 Seals), Blightbane Templar (20 Seals).
  - Bestiary: Emberwing Archer (25 pages at Bronze), Fangwild Tracker (60 pages).
  - Relic Vault, the best-looking: Astral Empress, Sakura Blademistress, Phoenix Sovereign, Celestial Valkyrie,
    Dawnfire Archangel.
  Mostly bows, staves, spears and daggers, which were rare.
- Every new Guardian has two Rift perks. Arena kits follow its weapon.
- The Guardians page is grouped by where each one comes from: Campaign, Arena, Towers, Rift Runs, Corruption &
  Bestiary, Relic Vault.
- All 28 are painted (five poses each). A Guardian marked `pendingArt` stays out of the Guardians page, the
  Vault and the Daily Rift, for future additions.

## Unreleased — Three new companions

- **Aurelion the Sunforged** (tier 12, melee). Main-game passive: +3% ability duration per milestone. Arena: a
  Bruiser whose Sunforged Rally strikes for 240% and gives the whole team +25% attack for 5 seconds. His Forge Heart
  heals him while he's below half health.
- **Veyra the Stormcaller** (tier 13, ranged). Main-game passive: +4% maximum mana per milestone. Arena: an Assassin
  whose attacks arc to a second enemy and whose Tempest calls 6 lightning bolts that can stun.
- **Malachar the Bonewarden** (tier 14, magic). Main-game passive: +0.5 hours offline cap per milestone. Arena: a
  Support whose Ossuary Rite raises the first fallen ally at 40% health (or shields everyone if nobody has fallen).
  His Bone Ward protects allies near death.
- **Each comes with:**
  - two evolved forms (Awakened and Transcendent) with painted art;
  - a card portrait and a painted battle figure;
  - a Journal collection entry.
  They follow the usual tier scaling: each new tier recruits for more gold and hits about 2.4× harder at the same
  level.
- **Arena balance.** Re-checked over 15,000 simulated fights: every kit and synergy wins 43–57%. Small tweaks: Veyra's
  arcs and bolts, Orin's taunt (4 s → 3 s), Thorne's shield (28% → 24%), Darius's attack.
- **Art.** Cursor painted the battle figures, cards and evolved forms. `art-src/new_companions/build.py` turns a
  painting into its atlas and layout.
## Performance pass

Measured in a 3-minute late-game session with constant tapping and abilities. Memory, page elements and game objects
stay flat, so there are no leaks. JavaScript is under 1% of frame time; nearly all the cost is drawing pixels.

- **Corruption tint is free now.** The violet wash over corrupted realms was a full-screen blended layer. It is now a
  tint on the backdrop image: the same look with no extra drawing.
- **Slow-device mode.** The frame-rate watch now first hides the drifting fog layers, pauses the realm's ambient
  particles and thins the Christmas snow, and only then lowers the resolution. In tests the fog layers were the most
  expensive optional effect, and the look barely changes without them. Full effects return after a long steady stretch
  at full sharpness. Fast phones never see a difference.
- **Companion paintings load when recruited.** The game no longer loads all 12 painted companion rigs in the
  background. Each is a large texture: a new player held about 317 MB of art, now about 216 MB. A recruited companion's
  painting downloads on the spot, and they are drawn as a stand-in until it arrives.

## Arena polish

- **Team synergies.** Five team bonuses for building around a theme. Your Guardian counts, and bots get theirs too.
  - **Shield Wall** (2+ Tanks): every ally takes 12% less damage.
  - **Arcane Circle** (2+ Mages): ultimates hit 25% harder.
  - **Hunters' Mark** (2+ Assassins): +10% critical chance.
  - **Vanguard** (3+ front-liners): +10% health.
  - **Balanced Party** (front-liner, Mage or Assassin, and Support): the team starts with 10 energy.

  The Arena hall lights up the ones your team has. Opponent cards and the fight screen show both teams' synergies.
  Over 12,000 simulated fights each synergy wins 46–54%, so they reward planning without being required.
- **Best-win replay.** Your win against the highest-rated opponent is kept and can be watched from the Arena hall.
  The fight engine is deterministic, so the replay stores only the seed, both teams and the moment of each tap and
  ultimate, and plays out exactly as it happened.
- **Gladiator Border.** An exclusive bronze-and-crimson portrait border for 800 Arena Tokens, bought once. You wear it
  from Equipment like the other exclusive borders.
- **Painted league badges, when ready.** League badges use painted art from `public/assets/ui/arena/league-<id>.webp`
  once listed in that folder's manifest. Until then they keep the drawn badge.
- **Saves.** Save version 36 (the best-win replay). A malformed replay is dropped without touching the rest of the
  save.

## Playtest fixes

Playtest pass: new, mid-game and late-game (Corruption) saves at 360×640 and 390×844. Every screen and menu page was
opened, and the flows played were the Corruption Seal, welcome-back, chests and Arena forfeit and reload. No page
errors, and no layout overflow at either size.

- **Fixed: reloading mid-Arena-fight dodged the loss.** The check for an unfinished fight ran before the save was
  loaded, so it never fired. A fight interrupted by closing or reloading the game now counts as a loss, as intended.
- **Fixed: Bestiary toast spam.** Entering a new realm, or playing with the empty book every existing player starts
  with, showed one "New Bestiary page" toast per monster. New pages are now gathered into one toast every few seconds
  ("3 new Bestiary pages: …"). Rank-ups still get their own toast.
- The Arena's ultimate banner no longer covers the fight timer.

## Arena: easier start

- **Easy is easy now.** Playtesting showed a strong team losing an Easy fight. Ultimates came almost only from taps,
  so a player who hadn't learned to tap was crushed even by Easy bots. The changes:
  - Every fighter now charges 4 energy a second on its own.
  - Taps give 0.8 energy each, down from 1.2.
  - Easy bots tap and react much slower and bring 1.5 fewer stars.
  - Bots at low ratings are gentler overall. Hard bots are sharper than their rating.
- **Auto-cast.** A new button in the fight fires ready ultimates for you after a short beat. It is remembered on this
  device.
- **Tap prompt.** "Tap anywhere to charge!" shows at the start of each fight until you tap a few times.
- **Result** (simulated, veteran team):

  | How you play | Easy | Fair | Hard |
  |---|---|---|---|
  | Never tapping | about 70% | | |
  | 2 taps a second | about 98% | 60–70% | |
  | 5 taps a second | | | over 90% at the start rating |

  Kit balance still holds at 42–56% each.
- Balance tool: `scripts/balance/arenaEasy.ts`.

## The Arena

- **New mode: the Arena** (hub menu, opens at stage 100 with 3 companions). It has its own screens: your Guardian and
  three companions fight another team, 4 against 4.
- **Arena-only kits.** Every companion, and every Guardian by weapon, gets an Arena role (Tank, Bruiser, Striker,
  Assassin, Mage or Support), a passive and an ultimate made just for this mode. Some examples:
  - Thorne taunts and shields.
  - Lyra shields the whole team.
  - Brannoc chains lightning and stuns.
  - Sylvara heals and roots.
  - Ysolde snipes the enemy's hardest hitter.
  - Orin survives his first killing blow.
  - Morrigan empties and silences the enemy closest to their ultimate.
- **Tap to charge, tap to cast.** Fighters attack on their own. Every tap on the battlefield charges your team's
  ultimates, and a glowing fighter fires theirs when tapped.
  - Fights last up to 60 seconds.
  - From 40 seconds, Overtime makes every hit stronger.
- **Level-synced.** Stars come from companion levels, evolutions and Guardian level, and each adds only 4% health and
  attack. Evolutions power up ultimates (+25% Awakened, +50% and starting energy Transcendent). Team choice and timing
  decide most fights.
- **Opponents.** You get three offers at a time: Easy, Fair and Hard. They are game-made bot teams, matched to your
  rating and stars, that tap faster as you climb. Fighting real players' saved teams is planned next.
- **Rating and leagues.** Elo rating, with Bronze, Silver, Gold, Platinum, Diamond and Mythic leagues.
- **Fights and tokens.** You get 10 fights a day. Wins pay Arena Tokens (more for Hard opponents and win streaks).
  Leaving a fight, or closing the game mid-fight, counts as a loss.
- **Arena shop.** Tokens buy Essence Flasks, Crystal Purses, Silver Keys and Golden Keys, with daily limits.
- **Balance.** Simulated over 10,000 fights:
  - Every kit wins 40–56% of the time.
  - Fights last about 25 seconds, and about 3% go to time.
  - One extra star wins about 64% of the time.
  - A player tapping 5 times a second beats one tapping 3 times a second about 70% of the time.
- **Saves.** Save version 35.

## Corruption (endgame past stage 1400)

- **Corrupted realms.** After the Obsidian Throne, the realms return Corrupted. Each loop is a Corruption tier: tier I
  is stages 1401–2800, tier II is 2801–4200, and so on.
  - The HUD and the realm banner show the tier.
  - A violet wash darkens corrupted backdrops.
- **Blights.** Every corrupted realm carries one of eight Blights, and a realm's Blight changes every tier:
  - **Ironhide:** taps −35%, companions +30%.
  - **Hollow Pact:** companions −35%, taps +30%.
  - **Regrowth:** monsters heal 2% a second.
  - **Hastened Doom:** boss timers −35%, bosses −20% health.
  - **Elite Horde:** one monster in four is a red-glowing Elite with three times the health and 2.5× gold.
  - **Gilded:** +50% health, double gold.
  - **Glass:** crits +60%, other hits −30%.
  - **Colossi:** bosses +60% health, timers +25%.
- **Seals.** Your first win against a corrupted realm's Realm Guardian at each tier earns that realm's Seal.
  - Each Seal multiplies damage in the realms by ×1.1, permanently.
  - Seals are kept through Rebirth and Ascension.
  - There are 14 Seals per tier.
- **Rewards.**
  - Corrupted Realm Guardians pay 2 extra Realm Crystals per tier.
  - Corrupted kills count double in the Bestiary.
- **The Corruption page** (hub menu) shows:
  - the Blight you are fighting now;
  - your Seals and their bonus;
  - every realm's Blight, stage range and Seal for each tier you have reached.
- **What it doesn't touch.** The Tower, Guild Raids, Rift Runs and offline progress are unchanged.
- **Saves.** Save version 34.

## Monster Bestiary

- **New: the Monster Bestiary** (hub menu). A page for each of the 84 realm monsters and realm bosses, grouped by realm,
  with their painted portraits. Monsters you haven't defeated show as shadows. Realms you haven't reached stay locked,
  with the stage that opens them.
- **Ranks.** Every kill counts. Each page climbs five ranks: Discovered, Bronze, Silver, Gold and Mythic.
  - Realm monsters need 1, 50, 250, 1,000 and 5,000 kills. A realm pass gives about 200 kills of each.
  - Realm bosses appear every tenth stage, so they need 1, 3, 10, 50 and 250.
- **Rewards.**
  - Each rank above Discovered adds **2% damage against that realm's monsters**, for the Guardian and companions.
    A fully Mythic realm gives +48%.
  - Each new rank pays Realm Crystals (1, 2, 3 and 5 for Bronze to Mythic), claimed from the book or with **Claim all**.
  - A toast announces new pages and ranks, and the hub tile shows a dot when crystals are waiting.
- **What counts.** Only kills in the main game count. Seasonal, Tower, Guild Raid and Rift monsters don't, and neither
  do offline kills. The book is kept through Rebirth and Ascension.
- **Saves.** Save version 33. The migration starts every book empty.

## Release check: saves, accounts and legal pages

- **One copy of the game plays at a time.** Opening the game in a second tab or window (for example the home-screen
  app and a browser tab) now stops the older copy. It stops saving and shows a "Playing somewhere else" card with a
  **Play here** button. Before this, two copies took turns overwriting each other's progress.
- **Saves from a newer version are kept safe.** If an older, cached copy of the game opens a save written by a newer
  version, it shows an "Update needed" card and leaves the save untouched. Before this, it set the save aside and
  started a new game over it.
- **Delete cloud account.** Settings, Account & cloud save, has a **Delete cloud account** button. You tap it twice
  to confirm. It permanently erases the player's cloud save, leaderboard name, guild membership and scores, signs
  them out, and keeps the progress on the device. It needs `supabase/migrations/0008_delete_account.sql` to be run
  once.
- **Privacy Policy and Terms of Service.** Two new pages, `privacy.html` and `terms.html`. They are linked from the
  bottom of Settings and next to the Google sign-in button.
- **Reduced motion.** A new player whose device asks for less motion starts with **Reduce effects** on.

## Release check: late-game tap lag and faster first load

- **Late-game tapping no longer lags.** When nearly every tap is a critical hit, the battle stays smooth.
  - **Hit-stop cooldown.** Each crit's brief slow motion now has a cooldown. Before this, constant crits kept the whole
    battle in slow motion, so damage numbers piled up and the monster stayed squashed.
  - **Hit flash.** The flash is a short blink with a gap after it, and it runs on real time. It no longer leaves the
    monster solid white. Companion hits don't flash.
  - **Crit effects.** Crit shake, burst and sound play at most about 7 times a second.
  - **Damage numbers.** Numbers float on real time and are capped at about 8 a second. They are scattered wider and
    drawn at no more than 2× resolution, with no blurred shadow. Crit and normal numbers use separate pools, so a
    number is never restyled and redrawn mid-fight.
- **Faster first load.** The first screen needs about 7 MB of art instead of about 15 MB.
  - Boot loads only the current realm's monsters, the companions you have recruited and your equipped gear.
  - Everything else loads in the background a few seconds later.
  - A companion recruited before its painting arrives is redrawn with it once the painting loads.

## Four late-game realms

- **Four new realms.** The realm cycle grows from 10 to 14, so on the first pass they cover stages 1001–1400. Players
  deeper than that meet them in every later cycle. Each realm has five monsters, a Realm Guardian and its own palette,
  ambience and music.
  - **The Clockwork Depths:** a buried city still ticking in the dark. Gear Golem, Steam Wraith, Brass Sentinel, Cog
    Spider, Furnace Automaton. Guardian: the Iron Overseer.
  - **The Bloodmoon Reach:** moors under a crimson moon. Moon Ghoul, Crimson Wraith, Gargoyle Sentry, Blood Hound,
    Crimson Knight. Guardian: the Crimson Countess.
  - **The Dreaming Garden:** flowers the size of towers. Bloom Golem, Spore Wisp, Petal Mantis, Dream Moth, Vine Hydra.
    Guardian: Somnia, the Dreaming Bloom.
  - **The Obsidian Throne:** a fortress of black glass. Obsidian Knight, Glass Wraith, Throne Guard, Molten Hound,
    Shadow Drake. Guardian: the Obsidian King.
- **Codex and Tower:** the Codex lists the 24 new monsters, and the Tower's floor rotation now draws from all 14 realms.
- **No balance change:** monster health and rewards depend on the stage, not the realm.
- **Art:** painted backdrops for all four late realms and HD paintings for all 24 of their monsters (Cursor generation
  Dec 2026, same Krampus / raid-boss pipeline).
- **Tests:** the switched-off layered-scene test now only covers the original ten realms.

## Unreleased

- Painted HUD Evolution Essence icon (`public/assets/ui/hud/essence.webp`).

## Unreleased — Daily Rewards and Welcome Back redesign

- **Daily Rewards** is redesigned:
  - A banner across the top, with a streak badge that glows from 3 days in a row.
  - A card for each day with its reward picture: claimed cards carry a green stamp, today's card glows and is
    tagged, and the rest wait.
  - Day 7 is a full-width grand chest card.
  - A week progress bar and a countdown to the next reward.
  - Claiming stamps the card and bursts its rewards.
- **Richer Day 4 and Day 7:** Day 4 now pays 3 crystals (was 1). Day 7 pays 6 crystals (was 2) and
  10 Evolution Essence on top of the Silver key. The Essence does not count toward the daily Essence cap.
- **Welcome Back** (offline earnings) is redesigned:
  - A night-sky banner shows how long you were away.
  - The faces of the companions who kept watch.
  - A big gold tile that counts up when the screen opens.
  - Tiles for monsters defeated and Arcade energy refilled.
  - A bar showing how much of the offline cap the absence used, with a hint to raise the cap when it is full.
  - "Collect" closes the screen.
- **Grammar fix:** the welcome screen no longer says "1 monsters".
- **Paintings:** both banners can be painted, at `public/assets/ui/daily/banner.webp` and
  `public/assets/ui/offline/banner.webp`. Daily cards can use `daily/gold|key|crystal.webp` and otherwise fall back
  to the painted currency icons.
- Painted Daily Rewards and Welcome Back banners (`public/assets/ui/daily/banner.webp`, `offline/banner.webp`).
- **Developer builds** expose the UI at `window.__TG.ui`.

## Unreleased — Evolution Essence polish

- **Companions screen:** an Essence counter shows how much Evolution Essence you hold and how much of today's
  150-a-day allowance from bosses, Guardians and chests you have used. It pulses when new Essence arrives, and
  appears once a companion is halfway to its first evolution.
- **Evolve button:** shows the Essence price with an icon, in red while you are short.
- **Chest reveal:** shows "+N Evolution Essence" when chests drop some.
- **Icon:** Essence has a drawn violet crystal-drop icon, replaced by `public/assets/ui/hud/essence.webp` once that
  painting is listed in the folder's manifest.

## Unreleased — Christmas present art

- The Christmas screen and its hub tile now show the painted present (and snowflake). The screen was built before
  the art list loaded and never refreshed, so the drawn icon stayed.

## Unreleased — Full-game balance pass

I ran 100 short games (10 play styles, first 1–3 days) and 25-day simulations of every play style, with the
Christmas event on. I then tuned whatever was too fast. The pace targets are in hours of active play.

| System | Before | After |
| --- | --- | --- |
| **Towers** | An engaged player cleared Normal 100 in about 2 hours, Hard 100 in about 3 and Mythic 100 on day 1 | Normal 100 in about 9–11 hours, Hard 100 in about 37 hours (about a week of daily play), Mythic 100 is a long-term goal (about 25 days at heavy play). Floor health now maps to stages 10–1,100 (Normal), 450–2,034 (Hard) and 1,250–4,418 (Mythic) |
| **Ascension** | Repeated Ascensions shrank to minutes each; one bot did 62 in 25 days | Each Ascension raises the next one's Rebirth goal by 4 (12, 16, 20…), so later Ascensions stay meaningful. Heavy play: first Ascension in about 14 hours, third in about 39 hours |
| **Companion Evolutions** | A casual player had all 12 Transcendent in about 5 hours of play, because gold costs stop mattering at depth | Evolving now also costs **Evolution Essence**, a new material that is kept through Rebirth and Ascension: 20 for Awakened, 60 for Transcendent (960 for the full set). Essence comes from bosses past stage 200 (a 10% drop), Realm Guardians (3), chests (Bronze 1, Silver 2, Golden 4, Celestial 10) and Guild Raid tiers (2 × the tier). Bosses, Guardians and chests give at most 150 a day. Heavy play has all 12 Transcendent in about 6 days (about 30–45 hours). A casual player has every companion Awakened in 1–2 weeks and Transcendent forms from about day 15 |
| **Frostfall Christmas event** | Snowflake monsters were limited only by their cooldowns, so engaged players finished the 1,000-Snowflake track on day 2 | Snowflake monsters wait 4 minutes (was 110 s) and Krampus 30 minutes (was 15). The track now takes about 28 hours of play: day 22 at about 70 minutes a day (the event lasts 25 days), about 2 weeks at 2 hours a day |
| **Rift Runs** | A Deep Rift run never ended: strong builds were still alive after 3 hours at stage 1,500. Three causes, all fixed: (1) once every Boon was maxed or banished, the Boon pick opened empty and the run waited forever (this could freeze a real run); (2) burn ticks were multiplied again and fed the burn, which then grew without end; (3) overkill damage carried to the next monster was multiplied again | Burns and carried overkill land as dealt. An empty Boon pick is skipped. Deep Rift health climbs faster the deeper you go. Deep runs now end between stage 105 and 170, after 30–95 minutes. Clearing stage 100 now takes a real build: about 6% for weak play, 28% for average, 54% for the best (runs take about 25–30 minutes). Monster health past stage 30 climbs 4% a stage (was 5%), to make up for the burn fix |
| **Guild Raids** | Engaged players scored about 650 Raid Points an attempt, not the 100 planned, and a strong build could score millions before the cap. Guilds would clear 6–7 tiers a week | Raid Points use a sliding scale: a steady attempt scores 100, ten times the damage about 200, a thousand times about 400. Typical attempts score 50–80 (idle or casual) or 170–280 (engaged). A full engaged guild clears about 4–5 tiers a week, a mixed one about 4, a casual one about 2. Medals: 1 per 8 points, so an engaged player earns about 25 an attempt. The raid boss now needs 2,000 times a steady attempt's damage to fall. No database change is needed |

Unchanged, because the sims found them in range:
- **Early game:** the first Realm Guardian falls at 25–50 active minutes, and the first Rebirth comes at 26–60 minutes for engaged players.
- **Rebirth cadence and stage depth:** unchanged.
- **Chests, the Codex and the Arcade:** unchanged.
- **Save version 32:** `evolutionEssence` and the daily Essence count (`essenceToday`).

The Rift sweep (`scripts/balance/riftSweep.ts`) can now go into the Deep Rift (`DEEP=1`). The balance sweep gained `RAIDPROBE=1`, which scores a practice raid at every session end, `DAYS=<n>` (calendar days at each profile's play rhythm), `TIMELINE=1` (per-session
snapshots) and `ASCEND_AT`, which now ascends relative to each Ascension's goal.

## Unreleased — Portrait border fix

- The Eternity and Frostfall portrait borders no longer lay their round painted ring over the square Guardian
  portrait, which didn't fit some Guardians. The portrait now shows the animated square border in the cosmetic's
  colours. The painted rings still show on the cosmetics' own cards.

## Unreleased — Companion Evolutions

- **Companions can evolve twice. Each evolution is permanent:** it is kept through every Rebirth and Ascension.

  | Form | Level needed | Gold cost | Damage | Milestone passive | Perk |
  | --- | --- | --- | --- | --- | --- |
  | Awakened | 500 | 30× the next level's cost | ×2 | ×1.5 | +3 milestones' worth of the passive stat |
  | Transcendent | 1500 | 60× the next level's cost | ×5 | ×2 | +8 milestones' worth of the passive stat |

  - The perk applies from level 1, so an evolved companion helps as soon as it is recruited again after a Rebirth.
- **Named forms:** every companion has two evolved forms, 24 in all (for example Kael, Dawnblade, then Kael, the
  Undying Dawn), each with its own name and title.
- **Companion cards** show the Evolve offer once a companion is halfway to the next level gate. They also show the
  form badge and the evolved name and title, and a painted evolved portrait when one exists
  (`public/assets/ui/companions/evolved/<id>-<2|3>.webp`, listed in its `manifest.json`).
- **Art:** painted Awakened and Transcendent portraits for all 12 companions (24 WebPs) on a dark navy card
  background, Cursor-generated Dec 2026 from each companion card as reference.
- **On the battlefield**, evolved companions glow: warm gold when Awakened, violet with a turning halo when
  Transcendent.
- **New titles:** The Awakener (first evolution) and Soulforged (all twelve Transcendent).
- **Balance** (`sim100`, `EVO=0` to compare):
  - Awakened forms arrive mid-game, around Rebirths 4–5 for the optimizer. Transcendent forms arrive late, when a
    run reaches stage 1250 or more.
  - The optimizer, tapper, idle and grinder profiles move little.
  - Long pushers and casual players gain the most: they pass walls they used to stall at.
- **Save version 31:** `evolutions`.

## Unreleased — Ascension

- **Ascension, a second prestige layer.** It opens at 12 Rebirths, in Rebirth & Skills.
  - **What resets:** everything a Rebirth resets, plus your Rebirths, skill points and every learned skill.
  - **What you get:** Ascension Stars. Each Ascension pays 8 Stars, plus 3 for every Rebirth past 12, plus 1 per
    150 stages reached.
  - **What's kept:** Stars, Constellations, Realm Crystals, cosmetics and titles, Tower floors, the Rift profile,
    Raid Medals, and your best stage and records.
  - **Confirmation:** the Ascend button asks for a second tap.
- **Constellations:** six permanent upgrades bought with Stars that never reset.

  | Constellation | Effect per level |
  | --- | --- |
  | Starfire | ×2 all damage, multiplying every other bonus |
  | Stellar Wealth | ×2 gold |
  | Star Harvest | +20% skill points per Rebirth |
  | Celestial Bond | +200% companion damage |
  | Comet's Path | +10 starting stages |
  | Astral Edge | Critical damage |

  - Two new stats (`starPower`, `starWealth`) count doublings. Monster health grows ×1.14 per stage, so only
    multiplying bonuses shift progress by meaningful stage counts.
- **Each Ascension adds +40 stages of Rebirth head start per Rebirth**, so the climb back is mostly a fast replay.
- **Ascendant skills:** every Guardian Path gains a 9th node, which opens after the first Ascension and needs the
  keystone. The six nodes are Starforged Will, Astral Host, Celestial Conduit, Primal Constellation, Eclipse Edge and
  Star Engine.
- **Art:** painted Constellation emblems (6) under `public/assets/ui/skills/ascension/` and Ascendant skill-node
  icons (`*-8.webp`, 6) under `public/assets/ui/skills/nodes/`, Cursor-generated Dec 2026.
- **Leaderboard:** Rebirths now count lifetime Rebirths (`pastRebirths`), so Ascending never drops a player's rank.
  The Rift stays open after an Ascension.
- **Balance** (`sim100`, new `ASCEND_AT` / `ASCEND_MAX` options):
  - The optimizer reaches Rebirth 12 at about 17 active hours.
  - Ascending once at 12 costs about 10 hours to climb back. After that it overtakes not Ascending: stage 2501
    arrives about 12 hours sooner (3,086 vs 3,786 active minutes).
  - Repeated Ascensions speed up each loop, from about 650 minutes per loop down to about 170.
  - Default profiles are unchanged.
- **Save version 30:** `ascensions`, `pastRebirths`, `starsEarned` and `constellations`.

## Unreleased — Guild Raids

- **Guild Raids replace the passive weekly guild boss**, which used to count kills.
  - Each ISO week every guild fights one Raid Boss with a shared health bar. Four bosses rotate:
    - **Gorrak, the Mountain Maw:** tap debuff, stone shield, crystal armour.
    - **Sylvanyx, Queen of Thorns:** companion debuff, banishment, seals.
    - **Vyrmathra, the Storm Wyrm:** mana drain, damage collapse, companion freeze.
    - **The Hollow King:** shade courtiers, mana drain, rises once more.
  - All four reuse the Tower finale fight mechanics, with two phases and a last stand.
  - When a tier's health runs out, the next, harder tier begins: 400 Raid Points per member (counting at least 3)
    for tier 1, ×1.5 per tier.
- **Attempts:** 3 per UTC day, each a 30-second fight using the player's Guardian, companions and abilities.
  - 100 Raid Points is what the player's own companions and steady tapping deal in 30 seconds
    (`GameSimulation.raidPointUnit`), so a new member's attempt is worth about as much as a veteran's. Abilities,
    crits and fast tapping score more.
  - A boss that falls inside the attempt adds 10 points per second left.
  - Points are capped at 1,200 per attempt.
  - Retreat ends the attempt early and keeps the points.
  - **Practice** runs an unscored attempt.
- **Rewards:**
  - Every tier the guild clears pays each member who attacked that week: 8 Realm Crystals and 25 Raid Medals times
    the tier, plus a Bronze key (tiers 1–2), Silver (3–5) or Golden (6+).
  - Last week's tiers are paid on the next visit. Each tier is paid once per save (`raidProgress.paidTiers`).
  - Attempts also pay Raid Medals: one per 15 points, up to 30.
- **Raid Shop:** Bronze, Silver and Golden keys, a Crystal Cache, the title **Raidbreaker** and the **Warlord Aura**.
- **Top guilds this week** board, and a per-member points list.
- **Server:** `supabase/migrations/0007_raids.sql` adds `raid_weeks`, `raid_attempts`, `my_raid`,
  `start_raid_attempt`, `finish_raid_attempt` and `raid_board`. It:
  - uses up an attempt when the attempt opens (3 a day);
  - caps points at 1,200, and at 60 a second plus 300 since the attempt opened;
  - scores nothing for an attempt finished after 15 minutes;
  - freezes the guild's size for the week when its first attempt starts.

  A score that cannot reach the server is kept on the device and sent later.
- **Saves:** SAVE_VERSION 29 adds `raidProgress` (medals, purchases, paid tiers).
- **Art:** painted HD raid bosses (Gorrak, Sylvanyx, Vyrmathra, Hollow King) in the Krampus pipeline, plus the
  Warlord Aura Raid Shop cosmetic (`fx-cos-warlord-aura`). Cursor-generated Dec 2026.

## Unreleased — Frostfall Christmas event (13 Dec 2026 to 7 Jan 2027, UTC)

- **The first full seasonal event.** `src/content/seasons.ts` gains `SeasonEvent`: a currency, monsters, a boss, a
  reward track and weather. The Lantern Festival now ends on 12 December, and anyone who bought the Lantern Arc
  keeps it.
- **Snowflakes** are the event currency. They are saved per season (`state.seasonEvent`; SAVE_VERSION 28 with a
  migration) and kept through Rebirth.
- **Christmas monsters:** the Gingerbread Brute, Frost Sprite, Coal Imp and Snowman Golem take the place of ordinary
  monsters in every realm and pay 1 Snowflake each.
  - They are paced by play time, not kills: after one appears, none can for 110 seconds of play, then each spawn has a
    35% chance.
  - They never appear in the Tower or the Rift.
- **Krampus** takes the place of an ordinary boss (never a Realm Guardian) at most once every 15 minutes of play and
  pays 8 Snowflakes.
- **Daily present:** once per UTC day, 15 Snowflakes and 5 Realm Crystals.
- **Reward track:** 12 milestones up to 1,000 Snowflakes.
  - Rewards include crystals, Bronze, Silver and Golden keys, the **Candy Cane Arc** slash trail, the **Frostfall
    Border**, the **Frostfall Aura** and the title **Frostfall Hero**.
  - After the track, every 100 Snowflakes adds a gift box (15 crystals and a key).
- **Event screen:** a new **Christmas** tile in the menu, shown only while the event runs. It has the countdown, the
  Snowflake total, the present, the track with Claim buttons and the event monsters. The tile gets a dot when
  something is ready.
- **Snowfall** on every battlefield during the event. "+1 Snowflake" pops over an event monster when it falls, and
  Krampus is announced when he appears.
- **Reward-only cosmetics:** reward trails (`reward: true`) cannot be bought. Exclusive cosmetics show where they are
  earned (`source`), and portrait borders are no longer hard-wired to the Eternity Border.
- **Pacing (balance sims):** 35–65 Snowflakes per active hour on every profile, plus the present. About 30 minutes a
  day finishes the track in roughly 23 days, an hour a day in about 2 weeks, and 3 hours a day in about 6 days.
- **Art:** painted HD monsters for Gingerbread Brute, Frost Sprite, Coal Imp, Snowman Golem and Krampus; Candy Cane Arc
  trail; Frostfall Aura and Border; event-screen snowflake, present and banner. Season monster art preloads with the
  shared specials while Frostfall runs.
- Review fixes for the painted Frostfall art: the snowflake icon had a checkerboard background baked in, now removed.
  The painted present was too faint and was dropped; it is restored as a solid deep-red gift with a gold-trimmed
  green ribbon (`public/assets/ui/season/present.webp`).

## Unreleased — Art touchups (shadow barrier, rune-sun, Hard Tower, Riftborn)

- Repainted `fx/barriers/shadow.webp` with a brighter violet rim so it reads on dark battlefields; listed again in
  the barriers manifest.
- Repainted `arcade/rune-sun.webp` (sun disc, no letter) and `journal/titles/riftborn.webp` (figure from a rift,
  no letter).
- Brightened `tower/hard.webp` with red lightning and ember glow so Hard mode stays readable when locked.
- The shadow barrier token gets a dark core and a violet rim behind the painted wisps, so it still reads on the purple
  realms.

## Unreleased — Painted combat FX, trails, cosmetics, barriers, HUD, Arcade and Shop

- Optional painted WebPs for combat effects (`public/assets/fx/`), slash trails, exclusive cosmetics,
  boss barriers, HUD glyphs, Arcade orbs/fallers/runes and Crystal Shop offers. Every image is
  manifest-driven; missing files keep the previous code-drawn art.
- `BootScene` loads FX manifests before baking procedural textures so painted keys win.
- `HitEffects` uses trail / weapon-skin textures untinted when present; Shop swatches show trail and
  offer art; Eternity Aura / Border / Oblivion's Edge and barrier shells use painted sprites with
  Graphics/CSS fallbacks.
- Unit test `tests/unit/paintedFx.test.ts` checks manifests against content ids and files.
- Converter: `scripts/paint_fx_to_webp.py` (luminance-to-alpha for additive FX).
- Review fixes:
  - Boss barriers show one painted token per remaining barrier, on the same orbit as before, so the count stays
    readable. Before, one big shell covered the boss's face.
  - The faint painted shadow barrier was left out until the Dec 2026 touchup (now restored in the barriers manifest).
  - Arcade hearts are sized correctly in Meteor Dash and Rune Echo. Before, they were huge and overlapped the field.
  - Gem Rush orbs show the painted gem at full size.

## Unreleased — Guardian-first players no longer stall

- **Why they stalled:** each Guardian level adds a little less damage than monster health grows per stage, while
  companions keep pace with it. A player who spent all their gold on the Guardian hit a hard wall around stage 135.
  In the balance sims, the Guardian-first "tapper" sat there for about 55 minutes and never reached a second Rebirth.
- **The fix is a hint, not a stat change.**
  - After a failed boss, if a companion recruit or level gives at least 3× more damage per gold than the next Guardian
    level (with the Guardian tapping 6 times a second), the game says "Your companions are falling behind" and offers
    a **Level companions** button that opens the Companions tab.
  - The Companions tab also shows its ready dot while that is true.
  - The hint shows at most once every 4 minutes.
  - Code: `GameSimulation.companionsFallingBehind`, with the tunables `companions.behindValueRatio` and
    `companions.behindTapsPerSecond` in `balance.ts`.
- **Balance sims, 6 seeds per profile, 300 active minutes:**
  - The Guardian-first tapper that follows the hint goes from stage **138 (1 Rebirth)** to **687 (6 Rebirths)**.
    Tapping still makes up 40–70% of its damage.
  - Every other profile's results are identical to before.
  - `scripts/balance/sim100.ts`: the Guardian-first bot follows the hint once it has seen it (`ignoreHints` turns
    this off).

## Unreleased — Skill card only when needed

- The Level-up card on the Skills screen no longer stays on screen while you scroll. It now opens when you tap a
  skill and closes with its × button, a tap anywhere else on the screen, a switch of path, or when the screen is
  reopened. While it is open it sits at the bottom of the screen, as before.

## Unreleased — HUD and Skills layout

- **Skills detail card** is pinned to the Rebirth & Skills screen shell (outside the scroll), so the Level-up panel
  stays put while the tree scrolls; tapping a skill scrolls it into view (`PathsPanel`, `GameUI`, `skills.css`).
- **Top bar currencies:** chest key totals move to a badge on the Equipment tab so gold and Realm Crystals stay
  readable (no more ellipsis cut-off on phones).
- **Rift button:** painted portal icon (`public/assets/ui/rift/portal.webp`) replaces the spinning CSS disk, on the
  top-bar button and in the Rift lobby's "Enter the Rift" card.
- **Rebirth skill points:** pushing past the gate now pays about ten times more (`perStagePast` 0.04 → 0.4,
  `curve` 0.00002 → 0.0004). Stage 892 on the fourth Rebirth (gate 400) pays 296 points instead of 28; the flat
  4 points at the gate are unchanged. The old payout could not keep up with node costs.

## Unreleased — Painted Skills / Rift / Tower / Journal icons

- **`src/ui/paintedArt.ts`:** optional painted WebPs per UI group via `manifest.json`, with SVG fallback until
  listed. Loaded once from `GameUI`; panels refresh through `onPaintedArtReady`.
- **Batch assets** under `public/assets/ui/`: Skills paths/nodes/stats/trees/rebirth portal; Rift boon families and
  fusions; Tower modes and crown; Journal achievement badges and title emblems; leaderboard laurel medals (ranks
  1–3). Wired in Paths, Rift, Tower, Journal and Leaderboard panels. Class names and test ids unchanged.
- Unit test `tests/unit/paintedArt.test.ts` checks every painted-art manifest id against content ids and files.
- Review fixes:
  - Fusion Boon cards no longer overlap their text.
  - Achievement badges sit beside the row with a bronze, silver or gold ring for tiers I to III, and unearned badges
    are dimmed rather than near-black.
  - The Tower mode art is larger.

## Unreleased — New Skills screen

- **Rebirth & Skills redone** to match the Equipment, Chests and Rift screens (`src/ui/panels/PathsPanel.ts`,
  new `src/ui/skills.css` and `src/ui/skillIcons.ts`).
  - **Rebirth card:** a ring that fills toward the Realm Guardian gate, the points a Rebirth pays now, the restart
    stage, and what is kept and what resets, above one large Rebirth button.
  - **Skill points:** the points to spend, the points earned in all, and a "Tree bonuses" list with the total each
    learned skill gives.
  - **Path cards:** one card per Guardian Path with its own emblem and colour, skills learned, progress, and a green
    dot when a skill there can be learned now.
  - **Drawn skill trees:** the eight skills of a path sit on a tree with lines between them. The lines light up as
    skills are learned. Each skill is a medallion with its own icon and a ring that fills with its level. Skills
    that can be learned glow, mastered ones turn gold, and locked ones show the Rebirths they need (for example R4).
  - **Detail card:** tap a skill to see its tier, its bonus now and at the next level, its cost, and what it still
    needs. You learn skills from this card: "Level up" buys one level, and the second button buys as many levels as
    your points allow.
  - Before the first Rebirth, the tree shows a preview of the six paths and what opens them.
- **Painted Arcanist skill nodes (8):** `public/assets/ui/skills/nodes/arcanist-0.webp` through
  `arcanist-7.webp`, keyed from AI source paintings in `art-src/skills/nodes/` via `scripts/paint_to_webp.py`.
- **Painted Nightblade and Artificer skill nodes (16):** `nightblade-0.webp`–`nightblade-7.webp` (violet
  `#c86bff`) and `artificer-0.webp`–`artificer-7.webp` (gold `#ffd166`), Cursor-generated then keyed by
  `scripts/paint_to_webp.py`; `skills/nodes/manifest.json` lists every non-empty node WebP.
- **Painted Beastwarden nodes 4–7** (cave den, keystone wolf, antler-eye, sovereign stag skull) and **six skill tree
  backgrounds** (`public/assets/ui/skills/trees/{vanguard,soulbinder,arcanist,beastwarden,nightblade,artificer}.webp`)
  at 768×1152 opaque WebP; manifests rebuilt from non-empty files.
- **Painted Rift fusion icons (15):** `public/assets/ui/rift/fusions/<id>.webp` for every entry in `FUSIONS`
  (`src/content/rift.ts`), keyed from `art-src/rift/fusions/` via `scripts/paint_to_webp.py`; manifest lists all
  fifteen.
- `GameController.upgradePathNodeMax` buys as many levels of a skill as the points allow. Game rules and saves are
  unchanged.

## Unreleased — Player-ready pass

- **Glyph Warden:** the painting no longer has numbers on its armour (they looked like the real glyphs to tap).
  The sockets are now blank and glowing. The script that did it is `art-src/hd_monsters/tools/blank_glyph_warden.py`.
- **Harder-to-cheat leaderboards:** `supabase/migrations/0006_hardening.sql`, to be run once in Supabase.
  - **Main board:** it can never be ahead of the player's own cloud save. Best stage and Rebirths can only grow as fast
    as play allows (+500 stages and +3 Rebirths at once, plus 60 stages and 1 Rebirth per 10 minutes away). Updates
    come at most every 10 seconds. Values over the limit are held back, never rejected, so no honest save is lost.
  - **Rift boards:** a report must include the run's length, with at least 4 seconds of play per stage (the fastest bot
    run averages 7.7). The board must be a real one, and Heat runs 1 to 15. The Deep Rift board needs stage 101 or
    higher, and the Heat board needs a cleared Rift. Each player can post at most 20 reports an hour. The old report
    function, which had no run length, is removed.
  - **Guild Rift race:** at most 900 stages per player per hour.
  - Existing scores that break the rules are brought back into line.
  - Tested against a local Postgres with stand-ins for Supabase's sign-in: rules, clamps, rate limits, and running the
    file twice.
  - Scores are still reported by the device, so this stops the easy cheats, not all of them.
- **Full balance check on the current game:**
  - The main game and Towers sweep (100 games, 10 playstyles) gives the same results as the approved balance pass.
    Nothing has drifted since.
  - The Rift sweep (90 runs) gives a median stage of 42 for weak bots, 72 for average and 100 for strong, with wins of
    23%, 47% and 63% in about 17–20 minutes.
  - Steeper health ramps, fewer Boon picks and stronger boss guards were each tried. None made the Rift harder for weak
    play without making it unwinnable for strong play, so the tuning is unchanged.
- **Roadmap:** brought up to date (accounts, cloud saves, guilds, the Rift and the Supabase setup are all done).

## Unreleased — Painted Rift enemies

### Added

- Ten original HD paintings for Rift stage enemies (`rift-shade`, `void-hound`, `prism-leech`, `frost-echo`,
  `ember-husk`, `drowned-echo`, `null-stalker`, `shard-mite`, `riven-knight`, `rift-maw`) under
  `public/assets/monsters/hd/`, with layouts in `layouts.hd.json`. Built via `art-src/hd_monsters/build.py` from
  gitignored sources in `art-src/hd_monsters/rift-src/`. Matching `MonsterDef` entries live in `src/content/monsters.ts`
  so BattleScene can resolve them.

### Changed

- `RIFT_ENEMIES` now use their own art ids with no tint (`0xffffff`). Renamed **Hollow Knight** to **Riven Knight**
  (`riven-knight`) so the name does not collide with another game.
- Entering a Rift run prefetches those enemy atlases, and `swapInMonsterArt` still paints if `modeChanged` cleared the
  actor while the atlas was downloading (otherwise Rift stages stayed on procedural silhouettes).

## Unreleased — Painted Rift bosses

### Added

- Ten boss-tier HD paintings (`rift-glyph-warden`, `rift-mirror-twins`, `rift-storm-herald`, `rift-hive-mother`,
  `rift-clockwork-titan`, `rift-void-weaver`, `rift-frost-colossus`, `rift-bone-choir`, `rift-eclipse-serpent`,
  `rift-sovereign`) under `public/assets/monsters/hd/`, with layouts and `MonsterDef` entries. Same pipeline as the
  Rift enemies (`art-src/hd_monsters/`).

### Changed

- `RIFT_BOSSES` now use those art ids with `tint: 0xffffff` (stages 10–100 map one painting each; Ascended / Unbound
  stages still run glyph / twins / storm remix rules until their own mechanics ship). Rift enter prefetches boss
  atlases with the stage enemies.

## Unreleased — Painted Rift overlay icons

### Added

- Seven painted tap icons under `public/assets/ui/rift/` (`glyph`, `egg`, `gear`, `skull`, `orb`, `mash`, `strike`)
  for Rift Boss overlays. Wired as `background-image` on the existing `.rift-glyph` / `.rift-egg` / `.rift-gear` /
  `.rift-skull` / `.rift-orb` / `.rift-mash` / `.rift-beat-core` classes; lit / done / urgent / stunned stay CSS
  filters. Class names, test ids and behaviour unchanged.

## [0.70.2] — 2026-12-10 — Cloud save adopt for pre-gear rows

### Fixed

- Cloud saves stamped past v22 without Gear Dust / Codex fields no longer fail to load. The game re-runs
  the gear migrations when those fields are missing, so sign-in can adopt the cloud row instead of leaving
  the player on a blank local save.
- A blank local save with a stale cloud link no longer uploads stage 1 over a good cloud row; it adopts the
  cloud progress instead. Unreadable cloud rows are left alone (no upload over them).

## [0.70.1] — 2026-12-10 — Slimmer publish pack

### Technical

- Keep Guardian/UI source sheets and optional CC0 music recordings out of the tracked tree again so the
  Grok Build pack stays under 50 MB. Atlases under `public/assets/` still ship; generative music remains
  the default style.

## Unreleased — Rift Runs (Stage 3: long-term play)

- **Lobby tabs:** Play, Daily, Challenges, Bestiary, Codex and Boards.
- **Heat** (after a first stage-100 win).
  - Seven modifiers can be stacked before a run, up to Heat 15: Short Fuse, Armoured, Steeper Rift, Lean Times,
    Narrow Windows, Scarcity and No Parry.
  - Each Heat adds +20% Essence and +10% crystals.
  - The best Heat won is recorded, and a win at Heat 10 earns the Heatwalker title.
- **Weekly mutator.** One rule change each ISO week, opt-in, for +25% Essence. There are 8: Mirror Week (every Rift
  Boss is twins), Borrowed Seconds, Glass World, Gold Rush, Legends Walk, Elite Hunt, The Swarm and Cursed Week.
  The week's best is recorded.
- **Daily Rift.**
  - Everyone plays the same seed with the same Guardian (lent if not owned). There are no Essence upgrades or
    mastery.
  - What a run offers (Boons, doors, events, Jackpots) now comes from a seeded draw count, so the same choices
    give the same offers.
  - One counted attempt a day (it counts from the start), for +50% Essence.
- **Challenge runs.** Six of them, unlocked by best stage 40 to 80: Pacifist, Glass Cannon, Lone Wolf, Cursed Path,
  Ascetic and Blitz. Each keeps its own best stage and board, and clearing stage 100 earns its title.
- **Boon codex.** Every Boon and fusion found is shown by family. A complete family pays 25 Essence, and all fusions
  pay 60.
- **Shareable run card.** The summary can make a 1080×1350 picture of the run (stage, Guardian, boss grades,
  fusions, Boons). It uses the system share sheet where there is one, and downloads otherwise.
- **Boards and the guild Rift race** (`supabase/migrations/0005_rift.sql`, `src/cloud/RiftBoards.ts`).
  - Deep Rift, Heat, Daily (per day) and one board per challenge, with the Guardian and build shown.
  - The weekly guild total of Rift stages cleared, through the existing guilds.
  - Client-reported, like the main leaderboard.
  - **The SQL must be run in Supabase once;** until then the Boards tab says the boards are not switched on yet.
- **Only one Rift run at a time:** a new run, Daily or challenge cannot start over a run in progress (Practice is
  separate).
- **Save version 27:** the Rift record gains Heat, the mutator setting, the weekly and daily records, challenge
  records and claimed codex sets; a run gains its mode, Heat, mutator, challenge and day.

## Unreleased — Rift Runs (Stage 2: the full Rift)

- **Seven new Rift Bosses**, each with a mechanic to learn (`src/simulation/rift/mechanics.ts`, drawn by
  `src/ui/rift/BossOverlay.ts`):

  | Stage | Boss | Mechanic |
  | --- | --- | --- |
  | 40 | Hive Mother | Pop eggs before they hatch; she is open while none are left. |
  | 50 | Clockwork Titan | Repeat a pattern on four gears to open its core. |
  | 60 | Void Weaver | Swipe her rune, or tap it on arrows. |
  | 70 | Frost Colossus | Tap heat orbs to melt three armour plates, mash to break free when frozen, and parry its slam. |
  | 80 | Bone Choir | Repeat the skulls' song, which grows each time; three misses end the run. |
  | 90 | Eclipse Serpent | Tap the safe side before each strike; glyphs return between strikes. |
  | 100 | Rift Sovereign | Five phases (glyphs, twins, storm, brood, choir), changing with its health. |

  The stage 1 remixes at 40–90 are gone.
- **Deep Rift.** After stage 100: seal the Rift (a win) or go deeper. Past 100 the nine bosses return faster and
  stricter (`riftBossForStage`), endlessly.
- **The full Boon catalogue: 105 Boons and 15 fusions.**
  - Holding both parts of a fusion makes it (Thunderclap, Inferno, War Band, Undying…). Fusions are stamped on
    screen, recorded in the Rift record and hinted on Boon cards.
  - New base-game hooks support them: cost multipliers, recruiting, crit chance, ability costs, mana overflow and
    overkill.
- **Between sections.**
  - Doors are now 3 of 5: Treasure, Elite, Shrine, Mystery (one of 12 events) and Bazaar (the shop at 30% off).
  - Shops sometimes carry a Cursed Relic.
- **Rare moments.**
  - Jackpot stages: gold, then a free Boon.
  - Last-second boss kills: +3 Essence and a reroll.
  - A BUILD COMPLETE stamp when Boons pass ×100 damage.
- **Guardians.**
  - Every Guardian has a second Rift perk, unlocked at mastery 2. Mastery comes from stages cleared.
  - Mastery levels 3–5 give a reroll, +5% time and the Riftborn title.
- **Bestiary and Practice.**
  - Losing to a boss unlocks its hint.
  - Any boss you have met can be fought in Practice: a fixed par build, a 90-second timer, no rewards and no
    fail. Practice never touches the saved run.
- **Rewards.**
  - Rift Bosses now pay chest keys to the main game (Wooden at 10 up to Celestial at 100).
  - New titles: Riftwalker (first win), Deep Diver (Deep Rift stage 150) and Riftborn.
- **Run history and ghost.** The Rift record keeps your best 10 runs. During a run, the strip shows how far ahead
  or behind your best run you are.
- **Pacing.**
  - The new Boons made builds much stronger, so the run was re-tuned with the bot sweep.
  - Stages now have 15 monsters and a 60-second collapse timer.
  - A Rift Boss's raised guard lets through 4% of damage (was 8%), so its mechanic matters even for strong builds.
  - The strongest Boons were capped: Guardian's Fury, Commander, Clean Sweep, Mana Engine, Golden Fist, Battle Mage
    and Archmage. Living Clock now makes stage timers four times longer instead of removing them.
  - Results over 120 runs:

    | Bots | Median stage | Wins |
    | --- | --- | --- |
    | Weak | 41 | 3 of 40 |
    | Average | 52 | 15 of 40 |
    | Strong | 90 | 19 of 40 |

  - *Departs from the plan's 40–60 minute target:* winning runs take about 18–25 minutes, because strong builds
    snowball through ordinary stages. The Rift Bosses set the pace instead.
- **Save version 26:** the Rift record gains fusions, hints, mastery, history and best-run splits; a run in progress
  gains its fusions, counters, route and splits.

## Unreleased — Rift Runs (Stage 1)

A roguelike mode with its own save. Plan: the "Tap Guardians: Rift Runs plan" doc.

- **Unlock.** A Rift portal button sits in the top bar, next to the menu. It is locked (with a hint) until the main game's first
  Rebirth (`RIFT.unlockRebirths`).
- **Separate save.** A run lives under its own storage key (`tap-guardians.rift`) and its own `RiftSimulation`
  (a `GameSimulation` subclass that layers rules through new `SimRules` hooks, so combat is not forked). Players can
  leave and come back at any time; the main game is paid offline time for the time spent in the Rift. Cloud saves,
  the leaderboard, Tower prizes, gift codes and telemetry always read the main game (`controller.main`).
- **The run.** 100 stages of 10 monsters, each stage on a collapse timer (42s); the timer running out, or a Rift Boss
  outlasting its timer, ends the run. Health ramps much faster than the main game, and harder still after stage 30.
  Every run starts at stage 1 with no levels, gear or companions; the chosen Guardian brings a perk Boon.
- **Boons.** 47 Boons (common, rare, legendary and cursed; stat Boons evolve over three picks) chosen from three
  cards every third stage and after bosses and Elites, with rerolls, banishes and synergy glows.
- **Between sections.** After each Rift Boss: a Boon, the Rift Merchant (rerolls, banishes, time potion, a sealed
  Rare Boon, cleanse a curse; paid in run gold) and a choice of path (Treasure, Elite or Shrine).
- **Rift Bosses.** Glyph Warden (tap glyphs in order to break its guard), Mirror Twins (hit the real twin; the fake
  flickers and heals when hit) and Storm Herald (strike as the ring closes; off-beat strikes heal it) at stages 10,
  20 and 30, with faster "Ascended" and "Unbound" remixes up to stage 90 and the Rift Sovereign at 100. Each is
  graded S–C and the best grade is kept.
- **Rewards.** Essence on every run, win or lose, spent on five permanent Rift upgrades; a few Realm Crystals for the
  main game every 10 stages and for each first boss kill.
- **Save version 25:** the main save gains the Rift record (`riftProfile`).
- **Enemies.** Stage enemies use painted HD art (`RIFT_ENEMIES`); bosses still reuse stand-in art with a violet tint
  (`RIFT_BOSSES` in `src/content/rift.ts`).
- *Departs from GAME_DESIGN.md*, which has no roguelike mode: added at the owner's request.
- Tuning: `scripts/balance/riftSweep.ts` (bots at three skill levels, 120 runs). Median stage reached: 41 for weak
  bots, 50 for average ones and 86 for strong ones, who win 45% of runs (a winning run takes about 30–40 minutes).
  The most common boss wall is the Mirror Twins.

## Unreleased — Balance pass (100-game sweep)

A headless sweep played the real simulation 100 times (10 playstyles × 10 seeds, 3–6 hours of play each, with
offline breaks) plus about 300 controlled runs. `scripts/balance/sim100.ts` is the harness; see its header to rerun it.

- **Taps scale with companions.** Each tap also deals 4% of the companions' total damage per second
  (`BALANCE.guardian.tapCompanionShare`). Before, taps did ~90% of damage up to stage 50, ~16% at stage 100 and 0%
  after, and tapping faster made no difference. Now, at 6 taps a second, taps are ~40% of damage at stage 100 and
  ~60% at stage 300; at 2 taps a second about 20%. It is a flat share: tap-damage bonuses swing from ×3 to ×65 with
  ability buffs, so they scale the Guardian's own hit rather than this part. To keep pacing, companion base damage
  goes from 0.77 to 0.58. Across 40 seeds the first Rebirth still lands at ~71 minutes (was ~76) and the first Realm
  Guardian fight at ~9 minutes (was ~10). Idle players are ~14% slower (their companions are weaker and they barely
  tap); engaged players who push past each gate climb faster than before. *Departs from GAME_DESIGN.md*, where tap
  damage came only from the Guardian's level: kept because tapping is the core action and it no longer mattered
  after the first realm.
- **Rebirth preview.** The Rebirth dialog shows the skill points now and at +50, +100 and +200 stages, with a tip to
  Rebirth when stuck rather than the moment it unlocks (in the sweep, rebirthing at once reached stage ~1,000 in
  12 hours against ~1,420 for waiting until stuck). A toast also says when every 10 more skill points are waiting.
- **Chest reminder.** When a boss beats you with chests ready, or keys pile up (three chests' worth of one tier), a
  toast offers an Open chests button that goes straight to the Chests tab (at most every 3 minutes). Bots that never
  opened chests sat near stage 100 for about 3 hours.
- **Codex by rarity.** The Codex now records every item at every rarity from Common to Divine (177 entries instead of
  27; items found only as special rewards count once). Each item shows a pip per rarity found. Milestones at 10%, 25%,
  50%, 75% and 100% pay a Bronze, Silver, Golden, Celestial and Celestial chest's worth of keys. Before, players found
  the whole droppable set in about an hour; now engaged bots are about halfway after 6 hours. Chest reveals mark
  first-time item-and-rarity finds. Save version 24: older Codex progress becomes the best rarity found plus every
  rarity of gear still owned; milestone claims start fresh under the new thresholds.
- **Endless Mythic Tower.** The Mythic Tower no longer ends at its finale: past floor 100 the floors keep climbing and
  getting harder (the same per-floor steepness), and every 10th floor pays its crystals and a key. The permanent damage
  bonus still stops at 100 floors. Normal and Hard still end at 100. Before, engaged players cleared Normal and Hard
  in their first session and had little left to climb.
- Unchanged by the sweep and left alone: gear upgrades (about +22% further over 30 seeds each with and without), chest
  pity (about 2 guarantees in 6 hours), offline gold (64% of an idle player's gold, almost none for active players),
  and the long stuck points sitting at the Realm Guardian gates.

## Unreleased — Painted chests

- All five chest tiers now use painted art (made in Cursor) on the Chests tab, in the opening reveal and on the Codex milestones. The reveal swaps the closed chest for an open one with light pouring out at the moment the lid would fly. Each open image was lined up with its closed twin so the chest does not jump, and painted chests are drawn a little larger to make up for the transparent margin in the images.
- The "New in Codex" badge in chest reveals now sits under the item's name instead of over its art.

## Unreleased — Gear systems

- **Gear Dust, salvage and upgrades.** Salvage turns unwanted gear into Gear Dust (more for rarer gear), from the item card or in bulk next to Sell. Dust upgrades any worn or packed item up to +10; each +1 adds 8% of the item's original stats (+10 is 1.8×). The first +1 costs 2 Dust on a Common and 400 on a Divine, and each level after costs more. Salvaging an upgraded item gives back half the Dust spent on it. Dust resets with a Rebirth, like keys and gear.
- **Auto-salvage.** An optional rule on the Gear tab: when a chest would not fit in the pack, the weakest unlocked gear up to the chosen rarity (Common to Epic) is salvaged to make room. Locked items and items saved in a loadout are never touched. A toast says what was salvaged.
- **New marks.** Freshly found items carry a red NEW badge until you look at them; a New filter and a Clear new button appear while any are unseen.
- **Chest pity.** Each chest tier guarantees a rarity after a run of bad luck, shown on its card with a meter: Rare from a Wooden Chest within 30, Epic from Bronze within 40, Legendary from Silver within 60, Mythic from Golden within 100 and Divine from Celestial within 150. The counters are kept through Rebirth. They are set at about three times the normal wait so they protect against bad luck without changing the pace: the balance playtest still has the first Realm Guardian fight at about 25 minutes (an earlier, tighter setting made it trivial).
- **Loadouts.** Three slots save what you are wearing and put it back on in one tap. Bulk Sell, bulk Salvage and Auto-salvage leave loadout gear alone. Loadouts are cleared by Rebirth with the gear.
- **Set tracker.** The set list shows each piece as Worn, Owned or Missing, the full-set bonus, and a Wear owned pieces button.
- **Codex.** A third Equipment tab lists every item in the game (Vault pieces excluded) by slot, with the best rarity found; undiscovered items show as pale silhouettes. Discovering 25%, 50%, 75% and 100% each pays a free chest's worth of keys (Bronze, Silver, Golden, Celestial). The Codex is kept through Rebirth; older saves start it from the gear they already own. Chest reveals mark first-time finds with a New in Codex badge.
- **Painted chest art hook.** The chests can use painted images: `public/assets/ui/chests/<tier>.webp` and `<tier>-open.webp`, switched on per tier in `manifest.json`. Tiers not listed keep the chests drawn in code.
- Save version 23, with a migration from 22.

## Unreleased — Equipment screen redesign

- Showcase card for the Guardian being played: framed portrait, title and name, a Gear power score, slots worn, sets complete, and a two-column list of every bonus the worn gear adds. The big paper-doll figure is gone, since gear no longer changes how a Guardian looks.
- The five gear slots are gold-rimmed gem sockets in one row, lit in the worn item's rarity colour, with the rarity named underneath. A green arrow marks a slot that has an upgrade waiting in the pack. Tapping a slot opens what is worn there and filters the collection to that slot; a socket glows when something is equipped into it.
- The collection is a grid of rarity-framed tiles (main stat, a pip per extra stat, Worn badge, upgrade arrow, lock), with a light sweep on Epic and better. Filter chips show slot icons and counts. The pack shows a fill meter.
- Tapping a tile slides up an item card: art with rarity rays, a Better / Weaker verdict, every stat with a green or red difference against what is worn (including stats you would lose), and large Equip, Sell and Lock buttons. Equipping closes the card and shows a toast.
- Chests tab: every tier has its own drawn chest (wood and iron, bronze, silver with sapphires, gold with rubies, celestial with stars) on a glowing pedestal. Ready chests rattle and glow and carry a "Ready ×N" badge; locked ones show how many keys are still needed. Each card has a key meter, a colour bar of the rarity odds with a legend, and big Open / Open N buttons. A key strip at the top shows every key you hold.
- Opening a chest plays a short reveal: the chest shakes, the lid flies open with a burst and spinning rays in the colour of the best item, then the loot drops in as rarity-framed cards with the best one marked. A "×N" badge shows how many chests were opened, Epic-or-better finds get a highlighted banner, and tapping the chest skips the animation.
- Friendlier controls: an **Open all ready chests** button opens every chest your keys allow (best tier first) in one reveal; when nothing is ready, the tab says how many more keys the nearest chest needs. A warning with a Manage gear button appears when the pack is nearly full. Drop rates fold away behind an "Up to Legendary" style summary, and the card text and buttons are larger.
- The reveal marks new items that beat your worn gear with an Upgrade badge and offers **Equip upgrades** and **Open another** next to Collect. The Gear tab has the same **Equip N upgrades** button, which puts on the best pack item for every slot. Upgrades are now judged by total stats.
- Animations respect reduced-motion settings.

## [0.69.0] — 2026-12-09 — Painted interface art

### Added

- **Painted icons** for the tabs (Guardian, Companions, Equipment, Skills, Tower), the menu tiles
  (Journal, Daily reward, Arcade, Shop, Leaderboard, Guilds), Settings, the currencies (gold, Realm
  Crystals, keys, plus Vault Sigil, mana and skill point for later use) and the six abilities, replacing
  the flat glyphs.
- **A painted stage medallion** with laurels, **a painted health bar frame** with gem caps (and a winged
  skull on top in boss fights), and **painted trim ornaments** at both ends of the bottom panel's gold line.
- Art made by the owner with ChatGPT through Cursor on a green screen (`art-src/ui/incoming/`), cut by
  `art-src/ui/build_ui.py`: grids are split into icons, the health bar into stretchable pieces.

### Fixed

- In boss fights the boss's name sat off-centre beside its BOSS tag and touched the skull on the health
  bar. The tag now takes the realm line's place above the name, the name is centred, and there is room
  above the skull.

## [0.68.0] — 2026-12-09 — Punchier battles and friendlier guidance

### Changed

- **Battles hit harder**: a split-second hit-stop on critical hits and a white-gold flash with a red-gold
  double ring and extra sparks; a boss falls in a beat of slow motion; damage numbers pop past full size
  and settle with a bounce, with critical numbers in a gold-to-orange fill; the health bar's pale trail
  lingers a moment longer so each hit's chunk is easy to see. All of it respects *Reduce effects*.
- **Red dots mean "something is waiting"**, in one style everywhere: on Companions when a new companion
  can be recruited, on Guardian when an ability can be learned, on Equipment when a chest can be opened,
  plus the existing ones on Skills, the menu, the Journal and the Daily reward.
- **Level up glows** when it has been affordable for a few seconds and not used.
- **The tutorial has six steps**, adding the Guardian (portrait, gear, switching, abilities) and the menu
  (daily reward, quests, Arcade, Shop and the Relic Vault).

## [0.67.0] — 2026-12-09 — A cleaner, friendlier look

### Changed

- **Look and feel** (`src/ui/polish.css`, loaded last): the bottom panel and dialogs get a painted frame
  with a gold trim and a gem at its centre; one gold style for main actions and one dark style for the
  rest, all with depth and a press-down; a bigger, glowing tab bar; stat chips with gold icons and
  numbers in the game's number font; headings with a gold rule; currency pills that pop when they rise
  and a ring of light round the stage badge.
- **Guardian panel**: the portrait card glows in the chosen Guardian's colour, with the name tinted to
  match, a level chip and a larger level-up button.
- **Abilities** are a grid of round icons with a gold level ring. Tap one for its details (effect, next
  level, mana, cooldown, duration); each has its Learn or Upgrade button with the price. The long
  explanation sits behind an ⓘ button.
- **Popups** sit in a slim stack at the very top of the battlefield, slide in and fade out, and the tap
  hint steps aside while one shows, instead of piling up over the monster.

### Fixed

- The gold coin spilled over the level-up price (image icons now fill their box).
- The Journal said "1 crystals".

## [0.66.1] — 2026-12-09 — Cleaner battlefield; fixes for typing on phones, Guardian size and portraits

### Changed

- **Four companions on the field instead of five**, two each side of the Guardian (all recruits still
  fight). Spare width is now shared out as even gaps on each side instead of packing everyone against the
  Guardian, and the spacing uses the chosen Guardian's real width. Saves that showed five keep the first
  four.
- **The monster stands behind the party's heads** (only slightly tucked in) instead of among their legs,
  so the party never hides it. A browser test checks on a 390 px phone, menu open and hidden, that
  nobody overlaps, the gaps are even and the monster stays behind the heads; the same was checked by
  hand at 360, 375 and 430 px.

### Fixed

- **Typing on a phone squashed the game.** Opening the keyboard (gift codes, leaderboard and guild names)
  shrank the whole game into the strip above it. The game now keeps its full height while a text box has
  focus and resizes once the keyboard is gone. Text boxes are at least 16 px so iPhone no longer zooms
  the page into them.
- **Guardians stood too big or too small beside the companions.** Every Guardian is now drawn at the same
  standing height, about a companion's, whatever size its sheet packed it at.
- **The Guardian portrait in the bottom panel** was cut from a fixed spot, so many Guardians showed a
  shoulder, a weapon or a wing. Each Guardian now has its own head-and-shoulders crop (`portrait` in
  `src/content/characters.ts`).

## [0.66.0] — 2026-12-09 — Gift codes

### Added

- **Gift codes** (Settings → Gift codes). Signed-in players type a code and get what it gives: Vault
  Sigils, Realm Crystals and/or chest keys. Each code works once per account; codes can have a use limit
  and an end date, and can be switched off. Unknown, expired, used-up and already-redeemed codes each get
  a plain message. The reward is added to the save and saved at once.
- The owner adds codes in Supabase; the how-to is at the top of
  `supabase/migrations/0004_gift_codes.sql`. The database checks every redemption
  (`redeem_gift_code`), so a code never pays twice; the game cannot read or change the code tables.

## [0.65.0] — 2026-12-09 — Vault Sigils

### Changed

- **The Relic Vault has its own currency: Vault Sigils.** Packs cost 45, 120 and 180 sigils instead of
  Realm Crystals, and a Vault Guardian already owned pays back 15 sigils. **Nothing in the game awards
  sigils yet**: they are meant to come from real-money purchases later, which are not built. Until then
  the Vault can be browsed but not spun, and says so. Realm Crystals keep every other use.
- The Vault header and the Shop's Vault card show sigils (in gold, so they never read as crystals).

### Save format

- **Version 22** adds the sigil balance; every existing save starts with none.

## [0.64.0] — 2026-12-09 — Playable Guardians

### Changed

- **Guardians replace worn gear looks.** The player now picks *who* fights, and gear is numbers only:
  equipping a weapon, helmet, armour, aura or attack effect changes stats, never the picture.
  - **Day one:** a new player picks one of three starters: Ironheart Vanguard, Stormcaller or
    Grave Reaper. The other two join at stage 50.
  - **Earned in battle (12):** Dawnforged Knight (stage 25), Duskwind Ranger (stage 40, the first
    archer), Moonwoven Warden (stage 75), Ironfist Monk (stage 100, fights bare-fisted), Emberlord
    (stage 150), Ashfang Rogue (stage 200, twin daggers), Watch Captain (stage 300), Ancient Champion
    (first Rebirth), Tidecaller Lancer (third Rebirth), Frostvein Sentinel (clear the Normal Tower),
    Thunderwake Breaker (clear the Hard Tower) and Bonechoir Cantor (defeat 250 bosses). A banner
    announces each one as it joins.
  - **Relic Vault (7):** Nightbloom Duelist, Hollow Sun King, Aurora Priestess, Meteorwake Titan,
    Bloodmoon Berserker, Voidbound and Solar Seraph. Every spin now wins a Vault Guardian. A Guardian
    already owned pays back 15 Realm Crystals.
  - A **Guardians page** (Equipment → *Change Guardian*) shows all 22, which ones you own, how to earn
    the rest, and a *Play* button. The HUD portrait, battle figure and Equipment figure follow the pick.
  - Thresholds live in `BALANCE.guardians`; the roster is `src/content/characters.ts`.
- **Livelier Guardian animation**, on the same paintings: breathing and a slow sway at rest, a squash
  into the wind-up and stretch through the swing, fading afterimages and a kick of dust on each blow,
  a flinch when a boss tell is missed or the boss timer runs out, and a raised-weapon victory leap
  when a boss falls.
- Guardian bodies now load on demand (only the plain fallback body is preloaded), so boot downloads
  ten fewer atlases.

### Added

- Eleven new Guardian paintings (Ironheart Vanguard, Stormcaller, Grave Reaper, Voidbound, Solar Seraph,
  Duskwind Ranger, Ironfist Monk, Ashfang Rogue, Tidecaller Lancer, Aurora Priestess, Bloodmoon
  Berserker) with all five attack poses. `art-src/guardians/build_guardian.py` keys the green screen, splits a
  sheet into its poses by shape (hand outlines in `<name>.cuts.json` for sheets whose effects tangle
  the poses), packs the atlas and writes `src/rendering/art/guardianSkinBodies.ts`. Adding a Guardian
  is: drop the sheet in `art-src/guardians/incoming/`, run the script, add a roster entry.

### Save format

- **Version 21.** Every Vault gear look a player owned (and any Vault gear still in the pack) is paid
  back at 36 Realm Crystals each, about the price of the spin. A look that was a Vault Guardian's
  armour or weapon (Umbra Plate or Eclipse Brand, Meteor Plate or Fall Hammer, Night-Petal Mail or
  Petal Rapier) also grants that Guardian. The old single Guardian is not a choice any more, so
  existing players pick a starter on their next visit. Owned Vault Guardians and the starter are
  saved; the free unlocks are worked out from progress and never stored.

### Departures from GAME_DESIGN.md

- The brief describes one Guardian whose look comes from gear. At the owner's request (9 Dec 2026)
  the look now comes from the chosen Guardian, and gear only adds stats, so any character can be
  added later without painting every armour on every body. Vault drops are Guardians, not gear looks.

## [0.63.0] — 2026-12-08 — Tower page redesign

### Changed

- **The Tower is now a full-screen page** (like Equipment) instead of a long scroll in the bottom panel:
  - Three **tower tiles** (Normal, Hard, Mythic), each with its progress bar, a lock when closed and its
    own colour. The page opens on the tower being climbed, else the highest one that is open.
  - A **scene** for the chosen floor: the enemy's painting over its realm's backdrop, floating, with name,
    realm and badges (realm boss, reward floor, empowered second lap, time limit, cleared). Boss floors get
    a red frame, floor 100 a pulsing gold one.
  - A **spire** of all 100 floors beside it, coloured by realm, lit up to the best floor, with a marker on
    the chosen floor and a crown that lights up when the tower is conquered.
  - A **floor slider** with − and + steps and *Floor 1* / *Next floor* shortcuts, and one big
    *Climb from floor N* button. Starting a climb closes the page so the battle is in view.
  - Stat chips (best floor, damage bonus, climbs, floor 100 wins), the weekly race card on Mythic with a
    *Standings* button, and the last climb.
  - Rules, the floor 100 boss (with its portrait, phases and abilities) and the floor guide (with realm
    thumbnails) fold away below.
- `src/ui/monsterPortrait.ts` cuts a monster's portrait from its HD battle sheet for use in menus.

### Fixed

- The guild boss health bar always looked empty (its fill was sized with width on an element scaled
  with a transform).

## [0.62.0] — 2026-12-08 — Guilds, Mythic Tower and weekly race, bug reports, play analytics

### Added

- **Guilds** (the menu tile is no longer locked when online accounts exist). Start a guild (open to
  anyone, or invite-only with a 6-character join code), browse open guilds or join with a code, up to
  20 members. Each week the guild fights a **guild boss**: every monster a member defeats is a hit
  (bosses 10, companions' offline kills count too), and its health is 1,500 hits per member (counting
  at least 3). When it falls every member claims 3 Realm Crystals and a Silver-or-better key, once a
  week. The roster shows each member's hits this week and best stage. Leaders can open or close the
  guild; a leaving leader hands over to the longest-serving member. Needs sign-in and a leaderboard name.
- **Mythic Tower**, a third Tower far harder than Hard (stage 260 plus 6.5 per floor; Hard ends at
  387), opened by clearing Hard floor 50. 2 crystals and a Silver-or-better key every tenth floor,
  2% permanent damage per floor, and a new finale, Nhal'Zeroth Unbound (18x health, 200 seconds,
  faster casting, title *Slayer of the Unbound*).
- **Weekly Tower race** on the Mythic Tower: the highest floor reached this week in a climb started
  from floor 1 (ties to whoever got there first). New *Tower race* tab on the Leaderboard and a note on
  the Mythic card. Next time the player plays after the week ends, 1st/2nd/3rd get 10/6/4 Realm
  Crystals and every racer gets 1 crystal and an Iron-or-better key, paid once.
- **Report a bug or send feedback** (Settings, Help): the note, game and device details, the last few
  game events and, if allowed, a copy of the save go to the `reports` table. No email or name is sent.
- **Play analytics** to the `events` table: an anonymous device id and visit id, session start and
  end (time played, taps, kills, parries), new best stages, boss wins and losses, Rebirths, Tower
  climbs, daily claims, sign-ins, guild actions and script errors. Off in development and the browser tests.
- `supabase/migrations/0003_community.sql`: the tables and checked database functions for all of
  the above, tested on Postgres 16 with Supabase-like roles. Players can add events and reports but
  not read them; guild and race tables are reachable only through functions that check the caller.

### Technical

- Save version 20 adds the Mythic Tower record. Active climbs remember their starting floor.
- `src/cloud/Community.ts`, `Analytics.ts`, `telemetry.ts`; `src/ui/ReportDialog.ts`,
  `src/ui/panels/GuildPanel.ts`; `GameSimulation.grantReward`; `BALANCE.community`; build id `__BUILD__`.
- Leaderboard, guild and race numbers come from players' devices, so they are not cheat-proof.

## [0.61.1] — 2026-12-08 — Google sign-in only, for now

### Changed

- The Account section offers only **Continue with Google**. The email sign-in link is switched off
  (`EMAIL_SIGN_IN` in `src/ui/CloudPanel.ts`): Supabase's built-in mailer only sends to the project's
  own team, at 2 emails an hour, so testers never received the link, and the owner chose not to set
  up an email service that requires a postal address. The email code stays in place; turning the flag
  back on brings the option back once custom SMTP is configured in Supabase.

## [0.61.0] — 2026-12-08 — Daily rewards, leaderboard, live-game guard

### Added

- **Daily reward.** One claim per UTC day (the same day boundary as daily quests). Claiming on
  consecutive days builds a 7-day streak with a bigger reward each day: gold worth 30, 60 and 120
  kills at the best stage reached, keys (day 5 pays two Iron-or-better keys), and Realm Crystals
  (day 7 pays two crystals and a Silver-or-better key). Missing a day starts the week again; day 8
  starts a new week but keeps counting the streak. Opens by itself once per visit when a reward is
  waiting (after any welcome-back message, and not for brand-new players), and from the menu's new
  *Daily reward* tile, which carries a dot while unclaimed. Rewards are in `BALANCE.dailyLogin`.
- **Leaderboard.** A new *Leaderboard* page in the menu ranks players by best stage or by Rebirths.
  Anyone can read it; signed-in players pick a public name (3 to 16 characters, unique) to join, and
  their entry updates whenever their cloud save syncs. Shows the top 50, the player's own rank and a
  "you" marker. Builds without online accounts show the tile locked.
- `supabase/migrations/0002_leaderboard.sql`: the `leaderboard` table, readable by everyone,
  writable only by its owner (Row Level Security), with unique names ignoring case.

### Changed

- **Only main can go live.** `scripts/guard-production.mjs` runs first in the Vercel build command
  and fails any production build that is not from `main` (for example `vercel --prod` from another
  branch, which had happened before). Vercel's own deployment policy setting needs a paid plan.
- **Browser tests pass again** (they had never finished: 144 tests at 20 to 60 seconds each, past
  the 25-minute limit). Diagnosis: GitHub's runners have no GPU, and emulated WebGL ran the game at
  about 3 frames a second, so taps crawled and every farming test timed out. CI now draws with
  Canvas 2D at 1x density (locally the WebGL path stays), splits the run across three machines with
  two browsers each (about 5 minutes per machine), runs the desktop project only for the layout specs
  (fullscreen, settings scroll, hidden menu), allows 120 seconds per test on CI, stops at 22 minutes
  so failures are always reported, and uploads each machine's report. `tapUntil` failures now say
  what was under the tap point. Two slow tests got more room (the boss test starts one kill short
  of the boss); the hidden-menu limits scale with the screen width. CI also keeps the e2e build.
- The corrupted-save warning stays up for 10 seconds instead of 2.6, so it is not missed during loading.

### Fixed

- The daily reward's Claim button stayed visible after claiming (`.buy-btn` overrode `[hidden]`),
  found by the new daily reward browser test.
- Save version 19 (adds the daily streak; older saves start with no claims). A damaged daily record
  resets the streak instead of failing the load. Kept through Rebirth.

## [0.60.0] — 2026-12-08 — Cloud saves and sign-in

### Added

- **Cloud saves.** Settings has a new *Account & cloud save* section. Players can keep playing as a
  guest (progress stays in the browser, as before) or sign in with Google or a one-tap email link
  (no password). Once signed in, progress uploads about every 45 seconds and whenever the game is
  put in the background, and the same account can be continued on another phone or computer.
- A new device, or one that has not been played since it last synced, loads the cloud progress by
  itself. When both this device and the cloud have new progress, a *Which progress?* dialog shows
  best stage, Rebirths and save time for each, marks the one further along, and replaces the other.
  A device with an out-of-date copy can never overwrite newer cloud progress.
- Signing out keeps the progress on the device. Reset account now also replaces the cloud save.
- `supabase/migrations/0001_saves.sql`: the `saves` table (one row per player, a revision counter,
  2 MB limit) with Row Level Security so each player can read and write only their own row.

### Technical

- `src/cloud/supabase.ts` (fetch-only Supabase Auth and REST client, no new dependencies),
  `src/cloud/CloudSync.ts` (sync rules), `src/cloud/setup.ts`, `src/ui/CloudPanel.ts`.
  `SaveManager.readRaw` and `replaceWith`; `GameController.adoptSave`.
- `vite.config.ts` exposes only `NEXT_PUBLIC_SUPABASE_*` (the project URL and public key from the
  Vercel Supabase integration). Secret and service-role keys are never bundled. Builds without those
  values, such as local development and the e2e build, have no Account section.
- The local save format is unchanged (no `SAVE_VERSION` bump): the cloud stores the local save text as is.
- New tests in `cloudSync.test.ts` cover first upload, a new device, both devices played, a stale
  device, an idle device, a cloud save from a newer build, token refresh, offline and sign-out.

## [0.59.0] — 2026-12-08 — Boss tells

### Added

- **Boss tells.** From highest stage 5, stage bosses and Realm Guardians wind up a heavy blow every 8 to
  11 seconds (the first 3.5 to 6 seconds into the fight). A glowing ring closes in on the boss and a
  PARRY shield button appears with a countdown ring: 1.6 seconds to tap it (1.25 against a Realm
  Guardian). A parry staggers the boss for 2.5 seconds, during which every hit deals 1.5x damage; a miss
  lets the boss land its blow and regain 5% of its maximum health. Tower floors keep their own boss
  abilities and have no tells. All numbers are in `BALANCE.bossTells`.
- The tell is not saved (like the Tower boss fight state), so the save format is unchanged.

### Design decision

- Not in the master brief (`GAME_DESIGN.md`): added at the owner's request on 8 Dec 2026, with the
  owner choosing the miss penalty (a small heal) and code-drawn visuals. The pacing tests model
  players without tells (`new GameSimulation({ bossTells: false })`, the default); the game turns them on.
  Players who parry clear bosses a little faster, players who never parry a little slower.

## [0.58.0] — 2026-12-08 — Weapons held in his hand

### Added

- The equipped weapon is back on the Guardian, held in his fist in every painted pose: standing, wind-up,
  strike, impact and recover, for the plain body, the five original sets (when the weapon is not part of
  the set's own painting) and all 16 painted armors. It is drawn just behind the body so his fingers
  close over the handle, its angle follows the forearm, and the swing trail follows the blade tip.
- Fist positions are read off each frame and kept in `art-src/gear_art/grips.json`; `grips.py` writes
  `src/rendering/art/guardianGrips.ts`. A test fails if a painted body has no grip for a frame.
- Rig parts can carry a pose per frame of their parent (`PartSpec.frameAnchors`).

## [0.57.1] — 2026-12-08 — More worn armor

### Added

- Painted Guardian bodies for **Tideglass Mail**, **Scale-Glass Mail**, **Nave Plate**, **Night-Petal
  Mail**, **Meteor Plate**, **Umbra Plate**, **Relic Cuirass**, **Ossuary Plate**, **Dune Lamellar** and
  **Gloam Plate** and **Char Plate**: 21 of 25 armors are now worn. Sheets drawn at a different scale from their standing
  picture are matched by head size (`ATTACK_HEAD_RATIO` in `build_armor.py`).
- `build_armor.py` cuts plain grey backdrops and baked-in checkerboards as well as green and magenta
  keys, and its green key un-mixes see-through glows (gold slashes stay gold instead of lime) and drops
  painted green floor shadows. Every
  armor body was rebuilt from its kept original with it.

### Not used yet (see `art-src/gear_art/ART_STATUS.md`)

- Solargrave Plate and Abyss
  Lamellar (new standing pictures, but the attack sheets show different armour; gold or purple hair),
  Regalia Cuirass and Rift Plate (no new art; old pair shares one design).

## [0.57.0] — 2026-12-08 — Worn armor paintings

### Added

- Armor can now have its own painting of the Guardian wearing it, in his standing pose and all four
  attack poses: **Permafrost Plate**, **Cinder Harness**, **Thicket Mail**, **Brass Stormplate** and
  **Salt Coat**. The four attack poses share one scale, about 92% of the standing height, so a crouch
  stays low and he does not grow when he swings. It shows whether the piece is worn gear or
  a Relic Vault look, and downloads only when equipped.
- Art pipeline in `art-src/gear_art/`: ChatGPT prompt packs for every gear piece (`PROMPTS.md`,
  `BATCHES.md`), `build_armor.py` to key and pack armor paintings, `slice_sheets.py` for six-piece sheets.

- New painted inventory art for 76 pieces (all Normal, Ascendant and Primordial gear except Solar
  Wake), cut out of the owner's equipment sheets by `art-src/gear_art/clean_items.py`: backgrounds
  removed, weapons straightened with the grip at the bottom, glows kept soft. Eternal (pixel art) and
  Absolute (poster crops) previews were not imported; those pieces keep their current art.
  `art-src/gear_art/ART_STATUS.md` lists every piece.
- Corrected painted art for the Eternal and Absolute sets and Solar Wake (50 pieces, from the owner's
  remaining-art patch), straightened and fitted the same way. 126 of 127 pieces now have the new art;
  Twilight Mantle got its own redrawn glow, so all 127 pieces now use the new art.

### Changed

- Auras that are not round (flat or tall rings) pulse instead of spinning.
- Inventory icons are no longer pasted onto the Guardian's head, chest or hand; they never looked worn.
  Gear without worn art stays off his body (the five original armor sets and auras still show) until its
  painting arrives. Weapons return gripped in his hand in a later update.

## [0.56.5] — 2026-12-07 — Battle Guardian body visible again

### Fixed

- Battle Guardian body no longer disappears when gear is equipped (torso uses a solid atlas
  image instead of a bend rope that dropped the figure while helm/weapon still drew).

## [0.56.4] — 2026-12-07 — Restore worn HD gear art

### Fixed

- Equipped gear uses the painted HD inventory art again (procedural wear stubs removed).
- Set pieces swap to dressed Guardian paintings so armor/helm/weapon look worn; other pieces
  attach to head / chest / weapon-hand sockets at body scale instead of giant floating icons.

## [0.56.3] — 2026-12-07 — Equipment collection copy

### Fixed

- Collection line says pack slots *used*, not “free”.

## [0.56.2] — 2026-12-07 — Wearable gear on the Guardian

### Fixed

- Equipped gear no longer floats as inventory icon sheets on the Guardian. Set armor uses the dressed body paintings; other pieces use procedural wearable overlays anchored to the head, chest and weapon hand in battle, portrait and Equipment.

## [0.56.1] — 2026-12-07 — Centre plain Guardian canvas art

### Fixed

- Plain Guardian doll / HUD portrait used the wrong atlas crop (`x: 6` instead of `x: 99`), so only the left half of the body showed. Canvas crops now match the HD atlas JSON.

## [0.56.0] — 2026-12-07 — Companion buy modes + Equipment dresser

### Added

- Companions tab has its own ×1 / ×5 / ×100 / Max upgrade amount control (shared with the Guardian).
- Equipment dresser: slot pins around a larger paper-doll Guardian, selected-slot detail, and a full collection list that includes worn gear.

### Fixed

- Guardian portrait and Equipment doll stay framed inside their panels (tighter fit, more headroom).
- Equipment collection shows every owned piece, including what is currently worn on the Guardian.

## [0.55.2] — 2026-12-07 — Vault images and phone scroll

### Fixed

- Relic Vault door/chamber art uses the app base URL so images load on the published host.
- Vault collection scrolls on phones (`touch-action: pan-y`); gear thumbs load eagerly so they appear in the list.

## [0.55.1] — 2026-12-07 — Strip leftover Vault gear stats

### Fixed

- Any Relic Vault pieces still in the pack or worn are converted to cosmetic looks on load (save v18) and never grant combat stats.
- Equipment list labels Vault leftovers as cosmetic-only.

## [0.55.0] — 2026-12-07 — Balance, companions buy modes, Vault cosmetics

### Added

- Companion upgrades use the same ×1 / ×5 / ×100 / Max buy modes as the Guardian.
- Relic Vault unlocks cosmetic looks (not combat gear). Equipment slots can wear a Vault look over normal gear.
- Vault armor / weapon / helm sheets layer onto the Guardian in battle, portrait, and Equipment doll.

### Changed

- Realm Crystal income cut again (Guardian 1, weeklies/achievements/tower finales nerfed).
- Rebirth skill points are much scarcer; skill trees are deeper and cost more.
- Each Rebirth raises the next gate by 100 stages (100 → 200 → 300 …).
- Vault set bonuses removed — cosmetics only (anti pay-to-win). Save v17 migrates old Vault items into looks.

## [0.54.0] — 2026-12-02 — Unique gear art pipeline

### Added

- Inventory and Vault set previews show gear thumbnails (painted PNG when available).
- First three Vault sets painted as unique PNGs: Hollow Sun, Tideglass Reliquary, Bloodglass Covenant (all five pieces each).

## [0.53.0] — 2026-12-02 — Painted Relic Vault

### Changed

- Relic Vault uses painted chamber and vault-door art instead of flat CSS shapes; the door spins and swings open on a pull.
- Shop Relic Vault entrance shows the painted door thumbnail.

## [0.52.0] — 2026-12-02 — Relic Vault presentation

### Changed

- Relic Vault screen: chamber atmosphere, richer door lock, ceremonial open flash, featured pack CTAs, and rarity-forward reveal cards.
- Shop Relic Vault entrance restyled to match the chamber look.

## [0.51.0] — 2026-12-02 — Rare Realm Crystals

### Changed

- Realm Crystals are scarce again: Guardian/mimic/keeper drops, quests, achievements, arcade payouts and tower finales all pay far less.
- Tower floors no longer pay crystals on every clear — only every tenth floor (1 crystal) plus the finale bounty (Vaelkrath 25, Nhal'Zeroth 60).
- Crystal mimics pay a flat 1 crystal (no stage scaling).

## [0.50.0] — 2026-12-02 — Vault rarities above Divine

### Added

- Four rarities above Divine: Ascendant, Primordial, Eternal, Absolute (Vault-only; never from free chests).
- Four more Vault sets (Solargrave, Deepmere Crown, Crownglass Regalia, Riftborn) for twenty total — five sets per Vault rarity.
- Vault pulls now roll those ultra rarities instead of Divine.

## [0.49.0] — 2026-12-02 — Relic Vault spins

### Added

- Sixteen Relic Vault Divine five-piece sets (Hollow Sun through Meteorwake).
- Relic Vault screen: spin the door lock, open the vault, reveal random Divine vault gear. Packs of 1, 3 or 5 spins, paid with Realm Crystals for now.
- Shop “Enter the Vault” opens the vault UI. Pieces never drop from normal loot. Real-money Relic Chests are still not enabled.

## [0.48.0] — 2026-12-02 — Relic Vault sets

### Added

- Three Relic Vault equipment sets (Hollow Sun, Tideglass Reliquary, Bloodglass Covenant): each is five Divine-floor pieces with a unique look and strong set bonuses.
- Shop Relic Vault showcase previews the sets. Pieces are lootbox-exclusive and never roll from normal chests. Real-money Relic Chests are not enabled.

## [0.47.0] — 2026-12-02 — Realm Exchange

### Added

- Realm Exchange in the Shop: spend Realm Crystals on arcade energy, mana, key bundles, a free chest pull, and stage skips.
- Crystals persist through Rebirth so the Exchange stays useful across runs.

### Changed

- Slash trails remain optional Looks; they are no longer the main crystal sink.
- Rebirth copy and the crystal HUD tip now say crystals are kept and spent in the Exchange.

## [0.46.0] — 2026-12-01 — Equipment paper doll

### Added

- Every equipment base has its own painted look. Equipping a piece puts it on the Guardian; unequipping returns that slot to plain clothes.
- The Equipment screen shows a live paper-doll Guardian beside the worn slots. Full sets keep their shared palette and bonuses.
- Gear also appears on the battlefield Guardian. Attack style follows the equipped weapon; slash colour follows attack-effect gear.

### Changed

- There is one playable Guardian for now. The five hero picker is gone; old saves that named a painted hero resolve to the Guardian.
- The HUD portrait is drawn from the current loadout and opens Equipment.

## [0.45.1] — 2026-12-01 — Companion spacing

### Changed

- Companions stand in rings either side of the Guardian with the menu open and hidden. Spacing follows their real widths, so none covers the Guardian or the companion in front of it, and the outer ones keep clear of the screen edges.

## [0.45.0] — 2026-12-01 — Smoother art, better attacks and a first-run tutorial

### Added

- A short four-step tutorial for new players: tap to strike, level up, hire companions and hide the menu. Each step highlights the button it talks about, taps still reach the monster while the card is open, and it shows once per device. Settings has a "Replay the tutorial" button.

### Changed

- Guardian and companion paintings render smoothly at every size: each one is resampled to a 512 px power-of-two atlas, and the game now builds mipmaps for it, which removes the crunchy, aliased look on phones.
- Guardian attacks swing in an arc and hop toward the monster with the feet planted, so the body no longer shears sideways like jelly. Every weapon now has two alternating attacks, and melee companions lunge with less bend.
- The Guardian's weapon trail passes behind the hero, so a swing no longer draws a line across the face.
- Hero portraits are re-cropped so each face is centred, with the hood, horns or hair in frame.
- The Settings credits line now describes the painted art.

### Security

- Published builds no longer include the read-only test hooks (`window.__tapGuardians`). The dev server and the browser tests' `e2e` build (`npm run build:e2e`) still have them.

### Fixed

- The Rebirth pacing test pins its clock outside the Lantern Festival, which began on 1 December and doubles special-monster spawns.
- The hidden-menu browser tests play a tougher stage, so the party can no longer swap the monster mid-check.

## [0.44.0] — 2026-11-30 — Living Guardians and companions

### Changed

- The five Guardians are repainted at high resolution (keeping each hero's face, outfit, weapon and colours) and their cards and portraits use the new paintings. The old pixel-art heroes and cards stay in the project behind the `HD_CHARACTER_ART` switch and the layered part rigs.
- Every Guardian and companion is drawn on a bendable strip, so the whole body sways, breathes and stretches, with cloaks, hair and robes rippling after the movement instead of the figure sitting still.
- Attacks use the whole body: a crouch and wind-up, a lunge or recoil on the blow, and a settle. The Guardian cycles through two swings per weapon (axe, spear, daggers, staff, bow); melee companions lunge, archers and casters recoil.
- Shots and blows land when the wind-up reaches the strike: arrows, orbs and bolts leave from the weapon hand, and weapon trails follow the bending blade.
- Weapon and aura lights: pulsing glows on staffs, orbs, blades and eyes, a coloured floor glow, and drifting embers, snow, leaves or motes per figure. The Guardian's glow grows as the weapon tier rises. Reduced effects switches the particles off.
- The Guardian and companions stand about 15% larger.

## [0.43.0] — 2026-11-30 — Better party and monster positions

### Changed

- The Guardian and companions stand clear of the fold arrow with the menu open, so the arrow no longer covers the Guardian's feet.
- With the menu hidden, the battlefield uses the extra height: the party stands lower and larger, with the companions fanned out behind the Guardian in an arc, and monsters grow up to 30% beyond their usual size to fill the space.
- With the menu open on short phones, monsters stand a little further back and use more of the room above the party.
- The battlefield is no longer held up at the painted ground line, now that the layered scenes are off; the party stands at the foot of the battlefield in both modes.

## [0.42.0] — 2026-11-29 — High-resolution companions

### Changed

- All 12 companions are repainted at high resolution, keeping each character's face, outfit, weapon and colours. The old 183 px figures (with leftover caption plates) looked soft and noisy on phones.
- Companions keep their breathing and sway idle, and casters (Lyra, Seraphina, Sylvara, Nerith, Ysolde, Morrigan, Darius, Thorne) gain a faint pulsing glow.
- Companion card portraits in the Companions tab are sharper (288 px).
- The old companion atlases stay in the project behind the `HD_COMPANIONS` switch. The five playable heroes are unchanged.

## [0.41.0] — 2026-11-29 — High-resolution enemies

### Changed

- Every enemy (60 realm monsters and bosses, the 7 special encounters and Nhal'Zeroth) is now a new high-resolution painting, replacing the low-resolution part sheets that looked soft and blocky when scaled up.
- Enemies stay animated: each one breathes and sways with an idle tuned to its kind (beasts, golems, treants, wraiths, serpents, elementals, knights, chests), and glowing creatures such as elementals, wraiths and lava or crystal golems pulse with an additive glow. Hit flashes, death and entrance animations are unchanged.
- Enemy art loads one realm at a time (with the neighbouring realms prefetched), and a tower or special enemy from another realm swaps in its painting as soon as it arrives.
- The old part-sheet monsters stay in the project behind the `HD_MONSTERS` switch.

## [0.40.0] — 2026-11-29 — New painted realm backdrops

### Changed

- All ten realms now use new painted full-screen backdrops (1080x1920) instead of the layered scenes built from the low-resolution part sheets, which looked soft and blocky on phones. Each realm keeps its identity (forest, crystal isles, frozen kingdom, volcano, sunken temples, void rift, golden desert, storm towers, toxic marsh, heavenly citadel) with an open arena floor under the monster and Guardian.
- Fog, ambient particles, light shafts and the slow breathing zoom still play over the new art. Companions stand in their regular positions, since the new backdrops have no floating perches.
- The layered scenes stay in the project behind the `LAYERED_SCENES` switch in `src/rendering/art/backgrounds/index.ts`.

## [0.39.0] — 2026-11-29 — Menu button for Journal, Arcade, Shop and Guilds

### Changed

- Journal, Arcade, Shop and Guilds leave the bottom bar. A menu button next to Settings in the top bar opens a small menu with all four, each showing a live summary (what is ready to claim, your Energy, your crystals). The bottom bar keeps Guardian, Companions, Equipment, Skills and Tower.
- Guilds is shown greyed out in the menu with "Needs online accounts", and tapping it does nothing.
- The mint claim dot moves to the menu button and the Journal entry.
- The menu closes with Escape, an outside tap, or choosing a page.

## [0.38.0] — 2026-11-29 — Journal, Arcade and Shop get their own pages

### Changed

- Journal, Arcade and Shop open as full-screen pages with a Back button, like Equipment and Skills. Each page header shows a live summary: what is ready to claim, your Energy, or your crystal balance.
- A mint dot on the Journal button shows when a quest or achievement reward is waiting.
- Quest, trail and mini-game lists use more columns on wide screens.
- Escape closes the open page, or the open dialog first. It is handled in one place, so it also reaches the Arcade mini-games while their page is open underneath.

## [0.37.0] — 2026-11-29 — Shop tab visible on phones

### Fixed

- The bottom bar shares its width between the visible tabs, so Shop no longer sits at the far edge and gets cut off on phones. Nothing is hidden behind a sideways scroll.

### Changed

- The touch and tab end-to-end tests wait longer for the monster on a busy machine, and the Settings check closes its dialog after the last ability.

## [0.36.0] — 2026-11-29 — Battlefield rhythm removed

### Removed

- The tap chain, the stage-boss tell, companion calls, and the next-prize line are gone. Chest keys are a chance drop again, with no guaranteed key after a dry stretch.

## [0.35.0] — 2026-11-29 — Battlefield rhythm

### Fixed

- Pictures and music are packed smaller, so publishing the game can finish uploading.

### Added

- A steady tap rhythm builds a chain, shown above the abilities. Each step hits a little harder. Mashing or stopping drops the chain.
- Stage bosses raise a gold tell. Tap during it to interrupt and hit harder. Miss it and the next few hits glance off. The boss timer is unchanged.
- Companions on the battlefield charge as they attack. Tap a glowing companion to call a heavier strike. One call at a time, then that companion charges again.
- One line above the abilities names what is next: the boss, a waiting boss, or the next chest key. A long stretch without a key now guarantees one.

## [0.34.0] — 2026-11-29 — Mana bar and one full cast

### Fixed

- The mana bar now shows the amount you have. The fill was stuck empty and the number was clipped inside the track.

### Changed

- A full mana bar pays for all five abilities at once. It does not refill a second full cast by the time they come off cooldown, so you wait on mana before the next round.

## [0.33.0] — 2026-11-29 — Five abilities, mana that matters

### Changed

- The ten Guardian abilities are now five. Rally Cry covers tap damage and critical strikes (Keen Eye, Executioner and Fortune's Edge). Frenzy covers companion damage and attack speed (Quickening and Beastcall). Meteor Storm, Treasure Sense and Titan's Might stay. A save keeps the highest level among the abilities that were combined (save version 16).
- Mana is a real limit. A full bar pays for one or two abilities, not the whole set, and it refills about one cast over a cooldown instead of all of them.

## [0.32.0] — 2026-11-28 — Offline earnings and a sharper battlefield

### Fixed

- Offline earnings now pay out when companions are already recruited. Waiting on a boss used to count as nothing and
  tell you to recruit companions. Companions keep farming the current stage's monsters for gold while you are away,
  and the boss is still left for you. With no companions, the welcome message still asks you to recruit them.
- Hiding the bottom menu no longer zooms the battlefield. The realm stays the same size, so companions on the outer
  islands remain on screen instead of being cropped away.
- Realms render more sharply. Phones draw at up to twice the screen density, and a slow device no longer drops all the
  way to a blurry single-pixel scale.

## [0.31.0] — 2026-11-27 — Battlefield view

### Added

- A small arrow above the bottom menu hides the stats, panel and tabs so mostly the battlefield shows. The mana
  bar and abilities stay at the bottom edge so they can still be cast, and the arrow brings the menu back. Tapping the
  monster works either way.

### Fixed

- Phones could show a light strip above or below the game when the browser toolbar changed height. The page background is
  now solid and dark, and the game sizes itself to the visible viewport.
- Lowering the render density on a slow device could leave the canvas stretched past the screen.

## [0.30.0] — 2026-11-27 — Familiars retire, companions step up

### Removed

- Familiars, boss eggs, the Familiars tab, the familiar art and the Familiar damage stat are gone. Old saves still
  load: familiars are dropped, every unhatched egg is paid back as 5 Realm Crystals, the Beastfriend achievements and
  the Egg Warden quest are removed, and gear that rolled Familiar damage now rolls Companion damage (save version 15).

### Changed

- Companions are stronger to make up for it: base damage is up 30%, damage grows a little faster with every level
  (x1.113 per level instead of x1.11) and milestone bonuses are 25% stronger.
- Beastcall now gives your companions a damage multiplier, and the Beastwarden skill path and Attack effect gear
  boost companion damage.
- Realm Guardians, the Vault Keeper and the tower finales pay Realm Crystals instead of eggs (Vaelkrath 300, Nhal'Zeroth 900).
- The tower boss ability Familiar Banishment is now Companion Banishment: one random companion cannot strike for 10 seconds.

## [0.29.0] — 2026-11-27 — The twelve new familiars, three at a time

### Added

- Twelve new painted familiars replace the old ten: Bloomspirit, Bulwark Beetle, Chainhorn, Cinderwing, Lunara,
  Shadefeather, Shardwing, Solpup, Stormclaw, Tidefin, Voidling and Wraithfang. Each is an animated rig cut from its
  supplied sheet, with a portrait on its card.
- Each familiar has its own special bonus while equipped, and every one uses a different stat: Bloomspirit all damage,
  Bulwark Beetle maximum mana, Chainhorn critical damage, Cinderwing tap damage, Lunara mana regeneration,
  Shadefeather critical chance, Shardwing ability power, Solpup gold, Stormclaw attack speed, Tidefin ability duration,
  Voidling familiar damage and Wraithfang companion damage. Owning a familiar still adds a small passive bonus.
- Up to three familiars can be equipped at once. They stand at the Guardian's feet and take turns striking, so more
  equipped familiars means more damage. A fourth cannot be equipped until one is unequipped (the card says "Slots full").
  A newly hatched familiar takes a free slot automatically.

### Changed

- Each familiar's strike is weaker than before (30% of tap damage instead of 60%), since three can now fight together.
- Save version 11. Saves carry the old familiars over one to one, with levels kept: Emberfang to Cinderwing, Frostling
  to Tidefin, Void Wisp to Voidling, Soul Dragon to Shardwing, Gilded Mimic to Solpup, Crystal Fox to Lunara, Shadow
  Raven to Shadefeather, Arcane Serpent to Wraithfang, Thunder Cub to Stormclaw and Celestial Owl to Bloomspirit. The
  familiar that was equipped keeps the first slot.

### Tooling

- `art-src/familiars.py` and `art-src/familiar_specs/` rebuild the familiar atlases from `art-src/familiar-sheets/`
  (not committed). Parts are picked by a seed point and a generous box, and a standing-animal builder lays them out.

## [0.28.1] — 2026-11-26 — Familiars are creatures again

### Changed

- The familiars are back to the 10 original creatures (Emberfang, Frostling, Void Wisp, Soul Dragon, Gilded Mimic,
  Crystal Fox, Shadow Raven, Arcane Serpent, Thunder Cub, Celestial Owl). The painted characters are the companions
  only, so a familiar is no longer the same person as a companion. Familiars still use placeholder art until their own
  sheets are supplied.
- Saves from 0.27 and 0.28 move their familiars back: levels and the equipped familiar go to the matching creature.
  Seraphina and Orin, which only existed in those versions, are dropped.
- The familiar tooling and portraits from 0.27.0 are removed.

## [0.28.0] — 2026-11-26 — New painted companions

### Changed

- The 12 companions (Kael, Lyra, Thorne, Seraphina, Vex, Darius, Brannoc, Sylvara, Nerith, Ysolde, Orin, Morrigan) are
  redrawn from the new higher-resolution character batches (`Tap_Guardians_Characters_batch_01` and `_02`). Each is an
  animated rig with its own cape or wings, weapon and floating effects. The familiars keep the art from 0.27.0.

### Tooling

- `art-src/companions.py` cuts parts with the same options as `familiars.py` (largest-piece filter, label clearing) and
  can turn a part drawn at an angle upright (`upright`), so diagonal swords, staffs and axes hang straight in the hand.

## [0.27.0] — 2026-11-26 — Painted familiars

### Changed

- The 12 new modular-parts character sheets (Kael, Lyra, Thorne, Seraphina, Vex, Darius, Brannoc, Sylvara, Nerith,
  Ysolde, Orin, Morrigan) are now the **familiars**. There are 12 of them instead of 10, each drawn as an animated rig
  that stands beside the Guardian, with a painted portrait on its Familiars tab card.
- The 12 **companions** are back to the art they had before the new sheets (the 0.24.4 look and the 0.26.1 card
  portraits are removed).
- Saves from before this version keep their familiars: each old familiar's level and equipped slot move to the new
  familiar that took its bonuses (Emberfang to Kael, Frostling to Ysolde, Void Wisp to Morrigan, Soul Dragon to
  Darius, Gilded Mimic to Nerith, Crystal Fox to Thorne, Shadow Raven to Vex, Arcane Serpent to Lyra, Thunder Cub to
  Brannoc, Celestial Owl to Sylvara). Seraphina and Orin are new to hatch.
- The development-only art gallery has a `?gallery=familiars` view.

## [0.26.0] — 2026-11-26 — Real recordings

### Added

- A **Real recordings** music style with 8 free-to-use tracks by independent composers: Magician Village (beardalaxy),
  Peaceful Ville (Bobjt), Village of Snow (zesona), Hot Springs Town (Kistol), Heavy Dungeon and Hope (MintoDog),
  Heartfelt Battle (request) and The Final Battle (skrjablin).
- Each realm plays a recording while you explore and fades to a battle track for its boss. The Music track picker
  lists the recordings so you can pick one for every realm.
- Every track is dedicated to the public domain (CC0 1.0) by its author on OpenGameArt.org. They were re-encoded to
  Ogg Vorbis and levelled to a common loudness. Credits are in `public/assets/music/CREDITS.txt` and `ASSETS.md`.
- The tracks (about 11 MB) download only when the style is chosen. If one fails to load the game falls back to the
  synthesized realm themes.

### Fixed

- A saved music track such as `constructor` is no longer treated as a valid song id.

## [0.25.0] — 2026-11-26 — Music overhaul

### Added

- A **Music track** picker in Settings. Leave it on "Follow the realm" or choose any single song to hear in every
  realm. The choice is saved and the song changes at the next bar.
- 10 new songs (16 in total): Rising Heroes, Ember Hearth, Night Chase, Dawnlight, Anvil Chorus, Open Sea, Twilight
  Garden, Iron Siege, Festival Lights and Abyssal Hymn. Every song has a short description and a harder boss remix.
- 4 new music styles: Orchestral (strings, brass, timpani), Synthwave (saw leads, pulsing bass, punchy drums),
  Lo-fi chill (electric piano with swing) and Cathedral (pipe organ with a pedal bass).

### Notes

- All music is still synthesized live in the browser with Web Audio. There are no recordings, samples or licensed
  tracks. The Calm drift and Music box styles play generated notes, so the track picker is disabled for them.

## [0.24.4] — 2026-11-26 — New companion looks

### Changed

- Replaced the art for all 12 companions (Kael, Lyra, Thorne, Seraphina, Vex, Darius, Brannoc, Sylvara, Nerith,
  Ysolde, Orin, Morrigan) with the new modular-parts sheets, rebuilt as animated rigs with their signature
  effects (wings, glows, orbiting shards, banners and tails) breathing and swaying.
- The new sheets are small, so the parts are upscaled 2x when cut and look a little soft up close.
- The development-only art gallery has a new `?gallery=companions` view.

## [0.24.3] — 2026-11-26 — Sharper special monsters

### Changed

- Replaced the art for the Gilded Mimic, Crystal Mimic, Time Phantom, Mana Wraith, Vault Keeper and Rift Walker
  with the new high-resolution sheets. The old ones were small and blurry; the new parts are about three times
  the resolution and are posed as fresh animated rigs (breathing, swaying capes and tails, orbiting gears,
  orbs and shards, pulsing glows).
- On-screen size and hitboxes are kept close to the old monsters. The Crystal Mimic now has one wide maw instead of
  two stacked ones, matching the new sheet.
- The development-only art gallery has a new `?gallery=special` view that shows all six special monsters.

## [0.24.2] — 2026-11-26 — Asset hygiene

### Changed

- Moved the old Shatterborn prototype's image assets to branch `cursor/legacy-assets-26d7`; the prototype code stays in `legacy/`.
- Re-saved the shipped images as plain pixel data only (pixels unchanged) and added a test that every shipped
  image is valid, under 2 MB, and carries no embedded text or metadata.

## [0.24.1] — 2026-11-26 — Trial freeze protection

### Fixed

- Hardening against a reported Trial freeze where taps stopped damaging monsters until the game was reopened.
  The battlefield now rebuilds itself when a Trial swaps your run, clears any half-finished realm fade,
  taps that were waiting, and the music's boss state, and re-creates the on-screen monster whenever it is out of
  step with the game's monster. The exact trigger has not been reproduced yet.
- A backdrop that is slow to load can no longer leave the screen dark or the realm change stuck.
- One failing part of the game can no longer stop the rest from running, and an unexpected error during a
  frame resets the fight instead of freezing the game.
- Companion and familiar attack timers can no longer get stuck in a runaway loop.
- Saves are untouched.

## [0.24.0] — 2026-11-26 — Composed music and a coin sound toggle

### Added

- Six composed themes (Banner March, Moonlit Drift, Stormrunner, Crystal Tide, Hollow Crown, Sunward Road), each a
  16-bar piece with a melody, bass line, drums and chords, assigned to the ten realms. Each realm keeps its own key
  and tempo. Bosses get a faster, harder version of the same theme.
- Music style "Chiptune" now plays the same themes in retro square-wave sound. "Calm" and "Music box" are unchanged.
- Settings, Sound: "Coin collect sound" switch to turn the coin chime off.

### Changed

- The coin chime is quieter and plays less often when many coins are collected at once.
- Saves are untouched. Existing players keep their music style, and the coin sound starts on.

## [0.23.0] — 2026-11-26 — New logo icons

### Changed

- Favicon, iPhone home-screen icon and the web app manifest icons use the new Tap Guardians logo (`-v2` files,
  so browsers and phones fetch fresh copies instead of the old cached ones). The old icons are removed.
- Saves and game progress are untouched.

## [0.22.2] — 2026-11-26 — Home-screen icons

### Added

- PNG app icons (iPhone home screen, Android and a maskable variant) and a web app manifest that opens the game
  as a standalone app when added to the home screen.

## [0.22.1] — 2026-11-26 — Forging removed

### Removed

- Item forging is gone: the Forge section on the Equipment screen, fragments from bosses and chests, and the
  Forgemaster achievement. Gear now comes only from chests.
- Older saves still load. A claimed Forgemaster achievement is dropped, and any leftover fragments are kept in
  the save but unused.

## [0.22.0] — 2026-11-26 — Arcade revamp

### Changed

- Mini-games open as their own full-screen page instead of a small sheet over the battle, so they no longer
  feel like the game is restarting. They start with a 3-2-1 countdown, pause on Back, Escape or when the tab
  is hidden, and show a result card with a rank, personal best and rewards. Leaving mid-game keeps what you earned.
- Four mini-games, each with its own look: Gem Rush (combo multiplier, gold gems, time clocks, bombs),
  Meteor Dash (new: catch gems, dodge meteors, three hearts), Rune Echo (hearts, replays a failed round) and
  Perfect Strike (a sweeping dial with a shrinking, moving arc).
- Arcade cards show an emblem, your best score as a bar, and a Play button.
- Older saves load unchanged; Meteor Dash starts with no best score.

## [0.21.0] — 2026-11-26 — Full screens for Equipment and Skills

### Changed

- Equipment is a full-screen page with Gear, Chests and Forge sections instead of one long scrolling panel.
  Worn gear and the pack share the first page, set bonuses fold away, and the Chests tab shows a dot when a
  chest can be opened.
- Rebirth and Skills is its own full-screen page, with a chip for each skill path (a dot marks paths with
  something you can afford) and your skill points shown in the header.
- The Skills tab is hidden until you reach the Rebirth stage, then shows a toast and a glowing dot while a
  Rebirth is available.
- The Realm Crystal tooltip now says what crystals are for.

## [0.20.0] — 2026-11-26 — Grind, then fly

### Changed

- The whole climb is a grind now. Monsters are tougher at the start, level-ups cost more, and enemy health
  climbs more steadily, so there is no sudden wall around stage 40 any more. Reaching stage 100 for the first
  Rebirth takes a good couple of hours of active play.
- Rebirth pays off much more. Every Rebirth now gives 10 skill points (was 5), +25% all damage (was +20%)
  and +20% gold (was +15%).

### Added

- A Rebirth head start. Each Rebirth moves your starting stage up by 3 (never past half of your best stage),
  and you begin the new run with a purse of gold worth 20 kills at that stage. Together with the skill tree
  this skips the early game, so each run to stage 100 gets quicker than the last. The Rebirth screen shows
  where you will start.

## [0.19.1] — 2026-11-26 — A harder climb

### Changed

- The early game no longer falls over in one tap. Monsters start tougher and grow faster each stage, bosses
  have more than twice the health they had, and guardian levels cost more and add less damage at every tenth
  level. Early bosses now take a few dozen taps and ordinary monsters take a couple, while kills pay a little
  less gold. Tapping alone slows down around stage 40; companions, familiars, gear and rebirth carry you
  further.

## [0.19.0] — 2026-11-26 — Pick your party

### Added

- Only five companions stand on the battlefield at a time. Each recruited companion card has an On the field
  toggle to choose who is shown; until you choose, the five strongest are shown. Hidden companions still fight
  and still count for every bonus. Your picks are saved.

### Changed

- Companions stand on the floating islands and ledges of each realm again. A perch that would put a companion
  behind or inside the monster is skipped, and that companion stands in a row at the foot of the battlefield
  instead, so nobody is drawn behind or inside an enemy, including the large bosses.

## [0.18.2] — 2026-11-26 — Feet on the ground

### Changed

- Heroes no longer look like they float. Their legs stay planted while the body breathes and sways, stretching
  and bending with it, and each foot lifts in turn as the hero shuffles their weight (bouncier for the Verdant
  Shade, steadier for the Reaver). Attacks now dip the body into a crouch on the wind-up and the front leg steps
  into the blow.

## [0.18.1] — 2026-11-26 — Heroes breathe

### Changed

- Heroes no longer stand stiff between blows. Each one idles with a slow breath, a weight shift, a drifting head,
  loose arms and a swaying cape, tuned to their weapon: the Reaver is heavy and slow, the Voidcaller and Frostward
  are calm, the Nightbow Ranger scans around, and the Verdant Shade is restless with twitching daggers. Frostward's
  eyes pulse. The idle eases off during an attack and returns afterwards.

## [0.18.0] — 2026-11-26 — Choose your hero

### Added

- A new game opens on a hero picker with five free heroes: Crimson Reaver (war axe), Voidcaller (void staff),
  Verdant Shade (twin daggers), Nightbow Ranger (longbow) and Frostward (crystal spear). The picker also appears
  after an account reset, and the portrait in the hero panel opens it again so you can switch any time.
- Each hero attacks the way their weapon would: the axe chops overhead and sweeps, the staff winds up and hurls a
  bolt of magic, the daggers flurry with alternating and crossed slashes, the bow nocks, draws and looses an
  arrow, and the spear pulls back and thrusts. Weapon trails follow the real weapon tip.
- The choice is purely cosmetic. Damage, upgrades and every other number are identical for all heroes, and the
  choice is stored in the save.

### Changed

- The old Guardian character is retired from play for now; the five heroes replace him. The name and portrait in
  the hero panel show the chosen hero.

## [0.17.1] — 2026-11-26

### Fixed

- The Guardian no longer has a pulsing light burst and spinning sparkles behind him that kept moving while he stood
  still. Only the character himself animates now.

## [0.17.0] — 2026-11-26 — Music style setting

### Added

- Settings > Sound > Music style lets you choose Realm themes (the original, which changes with each realm), Calm
  drift, Music box or Retro chiptune. The change is heard at once.
- All music is still generated live by the game's own synthesizer: no recordings, samples or third-party tunes, so
  there is nothing to license or credit.

## [0.16.1] — 2026-11-26

### Fixed

- The settings dialog could be taller than the screen, so scrolling to the bottom still left the Reset account button
  off-screen. Dialogs now fit inside the viewport and scroll internally, so every setting is reachable.

## [0.16.0] — 2026-11-26 — Tap sound setting

### Added

- Settings > Sound > Tap sound lets you change the sound each tap makes. Choose Classic (the old whoosh and thump),
  Soft thump, Wood tap, Pop, Chime or Silent. Picking an option plays it once so you can hear it.

### Changed

- The default tap sound is now the quieter Soft thump. Existing saves pick up the new default; choose Classic to
  keep the previous sound.

## [0.15.3] — 2026-11-26

### Fixed

- Companions are back in front of the monster. A companion whose scenery perch would sit inside the monster's body now
  stands on the ground beside the Guardian instead, and returns to its perch when the monster is gone or smaller.
- The Guardian's legs now move with his swing: the hips travel with the body and the legs open into a stride.

## [0.15.2] — 2026-11-26

### Changed

- Special encounters (Gilded and Crystal Mimic, Rift Walker, Mana Wraith, Time Phantom, Vault Keeper) now have their
  own on-screen size instead of inheriting the size of the realm monster they disguise, so the mimics are far smaller.

### Fixed

- A companion standing on a scenery perch behind the monster is now drawn behind it instead of looking like it is
  sitting on the monster's back.

## [0.15.1] — 2026-11-26

### Fixed

- The Guardian now stands still while idle. Only the glow and orbiters pulse; the body moves when he swings, celebrates or casts.

## [0.15.0] — 2026-11-26 — Painted Guardian

### Changed

- The Guardian is now drawn from the supplied modular sheet: crowned head, armour, both arms, legs, cape, shield
  and sword, as an animated rig. The sword arm still swings on every tap, and the cape, shield and crown sway.
- The four weapon tiers are the painted sword in steel, rune blue, violet and the original gold.
- The golden ring and light pillar from the sheet sit behind the Guardian, and its star orbiters circle slowly.
- The Guardian portrait in the HUD is cut from the painted head.
- The old code-drawn Guardian stays as a fallback if the artwork fails to load.

## [0.14.1] — 2026-11-26

### Changed

- The Mimic Chest is about a third smaller on screen so it no longer towers over the battlefield.

## [0.14.0] — 2026-11-26 — Painted companions

### Changed

- All 12 companions are now drawn from the supplied part sheets: Kael, Lyra, Thorne, Seraphina, Vex, Darius,
  Brannoc, Sylvara, Nerith, Ysolde, Orin and Morrigan. Each is a rig of separate parts (head, torso, arms, legs,
  capes, wings, staffs and weapons, glows) that breathes, sways and bobs while idle.
- Companions swing their weapon arm every time they strike, harder for melee fighters and lighter for archers and
  casters.
- Glows, wings, orbs and shard rings pulse with an additive blend.
- The Guardian is still the original drawn character. The old drawn companion art remains only as a fallback if a
  companion's atlas cannot be loaded.

### Added

- `art-src/companions.py` and `art-src/companion_specs/` cut each sheet part by part (keying the cream page from
  each part's edge so pale robes survive) and assemble the rigs, with a preview renderer.

### Known limits

- The sheets are small, so companion parts are stored at half size and look soft when enlarged.
- The sheets have no thighs, so legs are stretched shin pieces hidden under skirts and hems.

## [0.13.0] — 2026-11-26 — Animated realm scenes

### Added

- Every realm has a layered scene built from the supplied environment sheets: sky, distant scenery, ruins, floating
  platforms, banners, glows, mist and more. In animated mode the clouds drift, platforms bob, banners sway, crystals
  and torches pulse, and mist, rain, embers and sparkles move.
- Companions stand on different parts of each realm (floating isles, stairs, towers, ledges, rocks and the ground),
  facing the monster, and ride along when their platform bobs.
- A new **Animated backgrounds** switch in Settings. Turning it off flattens each scene into one still picture and
  stops all scenery motion and ambient particles, which is much lighter on slow phones. Companions keep the same
  spots either way.
- `art-src/bgscene.py` and `art-src/bg_specs/` build the scenes (crop boxes, layer order, motion and perches per
  realm), with a preview renderer that shows where the monster, Guardian and each companion stand.

### Changed

- The flat painted backdrops remain only as a fallback while a scene loads or if it cannot be loaded. Only the
  neighbouring realms are downloaded ahead of time.
- The environment sheets are small, so skies and far scenery look soft.

## [0.12.0] — 2026-11-26 — Painted monsters for every zone

### Changed

- All 48 monsters and bosses of zones 3 to 10 (Frostveil, Ashen Wastes, Drowned Kingdom, Endless Void, Gilded
  Dunes, Stormspire, Venom Marsh and Celestial Citadel) use the supplied painted art, rebuilt as animated rigs with
  idle, hit-flash, enter and death animations. Elder, Realm Guardian and Ascendant versions reuse the same art.
- The seven special encounters (Crystal Mimic, Gilded Mimic, Mimic Chest, Mana Wraith, Rift Walker, Time Phantom
  and Vault Keeper) use supplied art as well, shared by every realm's version of that special.
- The zone 9, zone 10 and special sheets are small, so those monsters look softer than the rest.

### Added

- The art pipeline reads a per-monster spec (`art-src/specs/`, `art-src/layout_specs/`) and removes white or dark
  sheet backgrounds automatically.

## [0.11.0] — 2026-11-25 — Painted Hollowwood monsters

### Changed

- The six Crystal Expanse monsters (Crystal Golem, Shardling, Prism Serpent, Geode Beast, Crystal Elemental and
  The Shard Colossus) use the supplied painted art too. The Shardling and Crystal Elemental float with orbiting
  shards and pulsing rings, the Prism Serpent undulates along its body and tail, and the Geode Beast trots.
- The six Hollowwood monsters (Corrupted Treant, Hollow Wolf, Thorn Beast, Forest Wraith, Moss Golem and
  The Hollow King) now use the supplied painted art. Each sheet is cut into parts and rebuilt as an animated rig,
  so they still breathe, sway, flash when hit and animate in and out as before. Elder, Realm Guardian and
  Ascendant versions reuse the same art at their usual size. Specials keep the procedural look for now.
- A monster whose art fails to load falls back to its procedural art.

### Fixed

- The Hollow Wolf is no longer oversized and off screen: monster bounds are now measured from the painted art
  instead of guessed, so every painted monster is fitted and centred correctly.
- Painted monsters move much more: legs alternate, the torso shifts its weight, shins follow the thighs, and
  arms, heads, capes and tails swing wider and faster.

### Added

- `art-src/`: the sheet slicer, layout definitions and preview tool used to build monster atlases.

## [0.10.0] — 2026-11-25 — Loot chests and the Mimic Chest

### Added

- Five tiers of chest keys (Wooden, Bronze, Silver, Golden, Celestial). Regular monsters sometimes drop a key,
  bosses drop them more reliably, every tenth stage boss drops a Bronze Key or better and a Realm Guardian
  drops a Silver Key or better. Higher key tiers are far rarer: a Celestial Key is about 1 in 1000 of all keys.
- Loot chests in the Gear tab. Each tier needs a set number of keys (3, 5, 8, 12 and 20) and has its own
  rarity table, so better chests mostly roll better gear. The lowest chests cannot roll the top rarities, the
  top chests never roll the lowest, and Divine gear is a very small chance from the Golden and Celestial
  chests. Chests are opened by hand, singly or all at once, with a reveal screen. Every chest also adds
  crafting fragments.
- A key counter in the top bar.
- The Mimic Chest, a chest with teeth that can appear in every realm on about 0.6% of regular spawns. It has
  extra health, runs away if you are slow, and pays 30 times the normal gold. Each realm tints it differently.
  It has its own journal entry, and the dev gallery shows all ten at `?gallery=mimic`.

### Changed

- Monsters and bosses no longer drop equipment directly. The Crystal Mimic and the Realm Guardian pay a key
  instead of an item. The Gear tab, tooltips and empty-pack text describe the new flow.
- Save format version 8 adds the key ring and the chests-opened counter. Older saves migrate with no keys.

## [0.9.0] — 2026-11-25 — Ten realms, relics retired

### Added

- Four new realms: the Gilded Dunes, the Stormspire, the Venom Marsh and the Celestial Citadel, each with a
  new AI-generated backdrop, ambient particles, music key, five monsters and a boss (24 new monsters). There
  are now ten realms of 100 stages, so the realms repeat only after stage 1000.
- The Rebirth card (with its Rebirth button and confirmation) now sits at the top of the Skills tab and works
  before and after the tree unlocks.

### Removed

- The Relics tab, Ancient Relics and Ancient Shards, now that the skill tree covers permanent progression.
  The HUD shard counter and the "Relic Hoarder" achievements are gone. Gear and familiars that gave shard or
  relic bonuses now give gold or damage instead, and the "starting stage" bonus lives in the Vanguard tree
  ("Forward March", which replaces "Unbreakable"). The Relic Keeper special is now the Vault Keeper and pays
  eggs and 5 Realm Crystals.

### Changed

- Save format version 7. Older saves migrate: each relic level you owned becomes one skill point, spare
  shards pay back one point per five (up to 500), and gear with a retired stat keeps its value on gold or
  damage.

## [0.8.1] — 2026-11-25 — Realm Guardians

### Added

- A Realm Guardian closes every realm: the boss on stages 100, 200, 300 and so on is an "Ascendant" version
  of the realm's boss. It is drawn larger, has 3x the health of a normal boss and a 45 second timer.
- Beating one pays a guaranteed Familiar egg, 10 Realm Crystals, bonus Fragments and an item, with 4x the
  gold of a normal boss. Then the battlefield changes to the next realm.
- The HUD shows a gold "REALM GUARDIAN" tag, and the progress label reads "until Realm Guardian" on those stages.

## [0.8.0] — 2026-11-25 — 100-stage realms, Rebirth skill tree, Arcade

### Added

- Each of the six realms now lasts 100 stages (600 in total), with a new look and monster lineup per
  stage and an Elder boss every 10 stages.
- A Rebirth skill tree. Rebirth now unlocks at stage 100 and grants skill points (5, plus more for every
  stage past 100). The tree is permanent, locked until your first Rebirth, with expensive multi-level
  upgrades and late nodes that need two to seven Rebirths. It replaces Guardian Paths and has no respec.
- An Arcade tab with three mini-games (Orb Rush, Rune Echo, Perfect Strike). Plays cost energy that
  regenerates over time and while offline. They pay stage-scaled gold and Realm Crystals.
- Settings now has a Danger zone with a confirmed full account reset.

### Changed

- Guardian upgrades and boss milestones give less damage, and monster health grows faster, so fights stay
  challenging for longer.
- Save format version 6. Older saves migrate; spent path points convert into the new system by restarting
  the tree with 5 skill points per Rebirth already taken.

## [0.7.0] — 2026-11-25 — Ability showpieces

### Added

- Every ability now plays its own cast animation with a big title card:
  - **Rally Cry**: golden shockwaves across the ground, a fan of light rays, a pillar of light and rising embers. The party pulses.
  - **Keen Eye**: the screen dims, a glint flashes on the Guardian's helm, a beam locks onto the monster and a reticle closes in before a bright flash.
  - **Frenzy**: a wave of fire washes across the battlefield and flame pillars erupt under every companion.
  - **Treasure Sense**: a golden sheen sweeps the screen, a shower of spinning coins rains down and sparkles burst around the Guardian.
- While an ability is active, a coloured aura and ground ring follow the Guardian (embers for Rally Cry and Frenzy, sparkles for Keen Eye and Treasure Sense).
- With reduced effects enabled the casts are shortened and the auras are hidden.

## [0.6.1] — 2026-11-25 — Performance

### Fixed

- Less lag: the light shafts and vignette are now baked into each realm backdrop once instead of being
  drawn as four extra full-screen layers every frame (roughly 1.5x the frame rate in software rendering).
- Turned off canvas multisampling, which costs a lot on phone GPUs for little visual gain.
- The automatic resolution step-down now reacts faster (below 50 fps for two seconds).

## [0.6.0] — 2026-11-25 — Responsive taps, quieter popups, new play screen

### Fixed

- Taps made while a monster is dying or spawning were silently dropped, which felt like missed hits.
  They now swing the Guardian immediately and are replayed on the next monster (up to three, for
  about 1.6 seconds of game time). The dead time between monsters is also shorter (spawn 0.32s to 0.2s, death 0.42s to
  0.3s, boss intro 1.35s to 1.0s).
- The transparent HUD frame no longer captures taps; only its buttons and chips do.
- The game now renders at up to 1.5x density instead of 2x and steps down automatically (to 1x) if the
  frame rate stays low, so taps are not delayed by slow frames.

### Changed

- Redesigned play screen: round stage medallion, compact currency chips, a slimmer monster nameplate
  and health bar, a shorter bottom panel, slimmer ability buttons, and lighter HUD effects (ready
  indicators now animate a ring instead of repainting a glow).
- Popups are slim and sit just under the monster nameplate instead of the middle of the screen: banners
  show for about 1.5s, at most two toasts stack (2.6s each), duplicates are merged, and none of them can
  be tapped, so taps pass through to the battlefield. The tap hint disappears after the first hit.
- Dialogs open as bottom sheets so the battle stays visible behind them.

## [0.5.4] — 2026-11-25 — Smaller party, bolder looks

### Changed

- At most six companions are drawn on the battlefield (your highest-tier recruits) so it never gets
  crowded. Every recruited companion still fights and earns damage.
- Each companion now has a signature effect that sets them apart: feathered, flame, crystal, leaf, fin or
  ghost wings, a sunburst, crescent moon, void rift, spinning chains, storm ring, tail, scarf, quiver,
  banner, orbiting sparks or souls, plus a coloured aura.
- Larger, clearer eyes on every hero.
- Guardian gets a spinning rune halo and a soft rim glow; monsters get an accent-coloured outer glow and
  top-down shading so they read better against the backdrop.

## [0.5.3] — 2026-11-25 — Calmer screen, new heroes

### Changed

- The party is now small and low on the battlefield, all turned towards the monster, which stays large
  and centred above them (the Guardian in the middle of the party). Allies lunge and fire towards the
  monster.
- Every companion has hand-built hero art (outfit, headgear, weapon, shield or floating orb) instead of
  reusing monster art: Kael's plate and kite shield, Lyra's moon staff, Thorne's tower shield and hammer,
  Seraphina's flame hair, Vex's hooded bow, Darius's horned greatsword, Brannoc's storm axe, Sylvara's
  antlers, Nerith's trident, Ysolde's crystals, Orin's chain axe and Morrigan's void crown.
- Less clutter: a slim mana bar, smaller ability buttons, a thinner HP bar and nameplate, and a quieter
  combat-stats strip.

## [0.5.2] — 2026-11-25 — Battlefield makeover

### Changed

- The battlefield is composed like a classic tap-RPG: the monster stands centre stage, the Guardian is
  bottom-centre in front of it, and recruited companions are scattered through the realm's scenery with
  perspective (far allies are smaller and drawn behind the monster, near allies in front of it).
- New `theme.css` layer: gilded stage badge, currency pills and HP bar, realm title flourish, glossy HP
  fill, gold-trimmed bottom panel and a glowing active tab.
- Abilities are round buttons floating over the bottom of the battlefield with a radial cooldown sweep,
  a ready glow and a mana bar above them, instead of a bar between the battlefield and the panel.
- The Guardian scales with the battlefield height so it never swallows the monster on short screens.

## [0.5.1] — 2026-11-25 — Companions on the battlefield

### Fixed

- The game froze after a companion's first strike. Companion and familiar strike animations tweened
  read-only actor positions, which threw inside Phaser's render loop and stopped it.
- Recruited companions and the equipped familiar were never drawn: their actors were not updated each
  frame, so they stayed fully transparent.

### Changed

- Recruited companions stand beside the Guardian in a party formation (up to four per rank, later
  recruits stepping back and up), mirrored to face the monster and drawn larger.
- Melee companions lunge and slash the monster; ranged and magic companions fire a projectile that
  bursts on impact. Companion damage no longer plays the Guardian's slash, sound or screen shake.
- Added a browser regression test that recruits a companion and keeps fighting.

## [0.5.0] — 2026-11-24 — Phase 6: Trials, Events and Shop

### Added

- Realm Trial (unlocks at highest stage 10) and Void Trial (unlocks at highest stage 40). Each is a
  timed run for Realm Crystals that sets the main run aside and restores it exactly when it ends.
  Leaving early pays the same reward as running out the clock.
- Trials tab with rules, unlock state, live countdown, best stage, run count and the last result, and
  a trial pill in the HUD while one runs.
- Shop tab with six cosmetic slash trails bought with Realm Crystals. The equipped trail colours the
  Guardian's slash.
- Lantern Festival seasonal event (1 December 2026 to 10 January 2027, UTC): special monsters appear
  twice as often and the Lantern Arc is sold only during the festival.
- Save format version 5 with migration from version 4.
- Unit tests for trials, seasons, cosmetics and the version 5 migration, and browser tests for the
  Trials and Shop tabs (142 unit tests and 26 browser tests in total across both viewports).

### Changed

- Rebirth shows a message instead of opening its dialog while a trial is running.
- The bottom navigation scrolls horizontally so all tabs fit on a phone.
- Guilds is labelled as needing online accounts instead of a phase date.

### Not in this release

- Guilds, Realm Raids, accounts, cloud saves and real-money purchases need a server and are not built.

## [0.4.0] — 2026-11-24 — Phase 5: Expanded Content

### Added

- Journal tab with three sections: quests, achievements and the collection.
- Daily quests (UTC day) and weekly quests (Monday UTC week) from fixed pools. Progress resets at
  each rollover, and completed quests are claimed for Realm Crystals.
- 39 achievements in 13 families, three tiers each. Each unlock is announced once and its reward is
  claimed in the Journal.
- Special monsters: six kinds (Gilded Mimic, Crystal Mimic, Rift Walker, Mana Wraith, Time Phantom,
  Relic Keeper) appear on 2% of regular spawns with 3x HP and a distinct look. They flee after 12
  seconds if not defeated.
- Six more companions (12 in total), each with a passive stat.
- Two more equipment sets: Emberlord and Starweave.
- Save format version 4 with migration from version 3.
- Unit tests for specials, quests, achievements, content sets and the version 4 migration, and a
  browser test for the Journal (119 unit tests in total).

### Changed

- Companions panel and layout hold twelve companions, with a minimum spacing so they stay readable.
- The Journal tab is unlocked.

## [0.3.0] — 2026-11-24 — Phase 4: Permanent Progression

### Added

- Rebirth from stage 60 (`balance.rebirth.stage`): resets stage, gold, Guardian level and companions,
  and keeps equipment, familiars, relics, paths, shards and records. Each Rebirth earns Ancient
  Shards and adds permanent all-damage and gold bonuses. A confirmation shows what is gained, reset
  and kept.
- Ancient Relics: ten relics bought with Ancient Shards. Each level costs more than the last.
- Guardian Paths: six paths with 48 nodes, prerequisites, Rebirth gates and skill points.
- Familiars: ten familiars hatched from boss eggs (25% per boss, always on milestone bosses). One
  familiar can be equipped; it strikes automatically and adds a passive bonus. The equipped familiar
  appears beside the Guardian.
- Offline progress: while the game is closed, companions and the equipped familiar keep fighting
  regular monsters (never bosses). Progress is capped at 8 hours plus relic and path bonuses. A
  welcome-back dialog summarises it.
- Save format version 3 with migration from version 2.
- Browser tests for the unlocked Phase 4 tabs and the Rebirth gate, and unit tests for progression,
  relics, paths, familiars, offline credit and the version 3 migration (105 unit tests in total).

### Changed

- Familiars, Guardian Paths and Ancient Relics tabs are unlocked.
- Ancient Shards are shown in the HUD.

## [0.2.0] — 2026-11-24 — Phase 3: Progression

### Added

- Six companions with a recruitment chain, upgrades, passives at milestones and automatic
  strikes. Companions appear beside the Guardian and lunge on each strike.
- Equipment: five slots, 18 item bases, seven rarities, primary and secondary stats, lock, sell,
  bulk sell, filter and sort, crafting from boss fragments, two set bonuses.
- Active abilities (Rally Cry, Keen Eye, Frenzy, Treasure Sense) powered by mana.
- Save format version 2 with migration from version 1.

### Changed

- Companion strike damage is no longer rounded to whole numbers, so upgrades always raise DPS.

## [0.1.0] — 2026-11-24 — Phase 1: Playable Core

### Added

- Phaser 3 + TypeScript + Vite project with strict type checking, Vitest and Playwright.
- Render-free `GameSimulation`: monster spawning, tap damage with crits, single-payout gold rewards,
  10 monsters per stage, 30-second bosses with retreat, retry and auto-challenge, stage and realm
  progression, Guardian level purchases (x1/x10/x100/MAX) with milestones and weapon tiers.
- Centralised balance values (`src/config/balance.ts`) and formulas (`src/economy/formulas.ts`)
  using break_eternity.js `Decimal` throughout the economy; letters and scientific number formats.
- Six realms and 36 monsters from the brief, drawn procedurally as animated part-based rigs.
- Procedural Guardian with idle animation, three alternating sword attacks, weapon trails and four
  sword tiers.
- Battlefield with AI-generated painted realm backdrops, fog, light beams, ambient particles, realm
  transitions, hit sparks, slashes, death bursts, pooled damage numbers and coin collection.
- Procedural Web Audio sound effects and per-realm generative music with a boss mode.
- HTML/CSS interface: stage, highest stage, realm, gold, Realm Crystals, monster name and health,
  monster counter, boss timer, Fight Boss / Retreat, combat stats, Guardian panel, eight-tab
  navigation with locked future panels, settings dialog, banners and notifications.
- Versioned local saves with validation, checksum, rolling backup, corrupt-save quarantine,
  migration table and a storage adapter interface; autosave and lifecycle handling.
- Unit tests (60) and browser tests (10 scenarios on mobile portrait and desktop).
- GitHub Actions CI and an opt-in GitHub Pages deployment workflow.
- Documentation: `GAME_DESIGN.md` (master brief, unchanged), `AGENTS.md`, `ARCHITECTURE.md`,
  `ROADMAP.md`, `ASSETS.md`, `README.md`.

### Changed

- The earlier "Shatterborn" HTML/JS prototype was moved, unchanged, to `legacy/shatterborn` and is
  not part of the build.

### Notes on the brief

- Realm Crystals are shown in the HUD (balance 0) because the brief lists them in the top
  interface; nothing awards them yet.
- The brief's "event" button, mana bar and ability buttons are omitted rather than shown as
  nonfunctional controls; they arrive with their systems.
