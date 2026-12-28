# Roadmap

Phases follow section 26 of [`GAME_DESIGN.md`](GAME_DESIGN.md). Each phase is built, tested and
documented before the next one starts. Phases 1 to 6 are done (Phase 2 has a few optional art items left);
everything since is in "After Phase 6 — owner requests" at the end. The numbers are tuned with bot sweeps
(`scripts/balance/sim100.ts` for the main game and Towers, `scripts/balance/riftSweep.ts` for the Rift);
playtesting on real phones is still the final check.

**Where things stand (Dec 2026):** the game is live on Vercel with testers. Supabase runs cloud saves, sign-in,
the leaderboard, guilds, gift codes, reports and analytics, and the Rift boards. Its database is set up by the SQL
files in `supabase/migrations/` (0001 to 0014), each run once in the Supabase SQL Editor.

**Open items:** real-money purchases (not approved yet; Vault Sigils will be sold only for real money, with no way
to earn them in play).

## Phase 1 — Playable Core (done)

| Item                     | Status | Notes |
| ------------------------ | ------ | ----- |
| Full-screen battlefield  | Done   | Portrait 720-wide world, responsive, safe areas, desktop column |
| Guardian character       | Done (temporary art) | Procedural cel-shaded rig, idle, 3 alternating attacks, celebrate hop, 4 sword tiers |
| Animated monsters        | Done (temporary art) | 60 monsters (5 + boss per realm, 10 realms), idle, hit, death, entrance, boss entrance |
| Manual tapping           | Done   | Touch and mouse, multi-touch, 20 taps/s limit, no taps on dead monsters |
| Damage calculations      | Done   | Decimal-based, crits, milestones every 10 levels |
| Health bars              | Done   | Animated fill with damage trail, boss variant |
| Damage numbers           | Done   | Pooled, crit styling, can be turned off |
| Gold rewards             | Done   | Paid exactly once per kill, animated coin collection |
| Guardian upgrades        | Done   | x1, x10, x100, MAX with affordability checks |
| Stage progression        | Done   | 10 monsters per stage, highest stage tracking, 10 realms that cycle after stage 1000 |
| Boss encounters          | Done   | 30 s timer, retreat, retry, auto-challenge |
| Basic saving             | Done   | Versioned local saves, validation, backup, quarantine, migrations |
| Settings                 | Done   | Volumes, auto boss, screen shake, reduced effects, damage numbers, notation, save, reset |

Visual foundation for Phase 2 already in place: painted realm backdrops, layered fog and light
beams, per-realm ambient particles, slash trails, impact sparks, death bursts, screen shake,
realm transition fades and banners, procedural sound effects and per-realm generative music.

Not in Phase 1 (by design): companions, equipment, abilities and mana, familiars, rebirth, relics,
paths, offline progress, accounts, cloud saves, quests, guilds, shop. Their tabs are visible but
locked and labelled with the phase they arrive in.

## Phase 2 — Visual Polish (mostly done)

- Guardian, companion and key boss HD bodies play painted attack / hit frame cycles from 2×2 AI contact sheets (windup → strike → impact → recover).
- Vaelkrath ships an HD atlas with painted attack frames (legacy PNG remains as fallback when HD is off).
- Boss entrances slam in with ground rings; Tower abilities get coloured telegraphs and cast poses.
- Weapon-tier flash/spark bursts scale with Guardian sword tier; layered synth SFX (hits, crits, boss appear, clears) feel fuller; Real recordings music style still uses the CC0 Ogg set.
- Production currency icons (`public/assets/ui/*.webp`), gold-rim stage badge / portrait frames, fight-status chips, and a narrow/short-phone HUD pass.
- Ability bar transitions and reduced-motion CSS; sim catch-up capped for phone hitch recovery.
- Live balance pass: softer first climb, stronger Rebirth/offline payoff, longer Tower floors, steadier quest/crystal economy.
- Still open: replace remaining procedural fallbacks where HD is off; keep the `RigBlueprint` / actor interface; commissioned UI chrome beyond currency icons if desired.

## Phase 3 — Progression (done)

| Item                           | Status | Notes |
| ------------------------------ | ------ | ----- |
| Companion recruitment          | Done   | 6 companions in a tier chain; recruit cost in gold, upgrades per level |
| Companions in battle           | Done   | Visible procedural companion actors that lunge on each automatic strike |
| Automatic companion attacks    | Done   | Per-companion strike timers; damage queued until a monster is alive |
| Companion milestone passives   | Done   | Passive bonuses at levels 10, 25, 50, 100, 250 |
| Equipment inventory            | Done   | 5 slots, 18 item bases, 7 rarities, primary and secondary stats, lock, sell, filter, sort |
| Loot chests                    | Done   | Monsters drop tiered keys (Wooden to Celestial); each tier opens a chest with its own rarity table, opened by hand in the Gear tab. Monsters no longer drop gear directly |
| Crafting                       | Done   | Boss fragments forge a random item of a chosen rarity |
| Set bonuses                    | Done   | 2 sets (Dawnforged, Moonwoven) active when every slot holds a set piece |
| Active abilities and mana      | Done   | Rally Cry, Keen Eye, Frenzy, Treasure Sense; mana regenerates with guardian level |
| Additional realms              | Existing | The 6 realms from Phase 1 were kept; no new realm art was added |

Not in Phase 3: familiars, rebirth, relics and paths (Phase 4); achievements and quests (Phase 5).

## Phase 4 — Permanent Progression (done)

| Item                    | Status | Notes |
| ----------------------- | ------ | ----- |
| Rebirth                 | Done   | Gate rises by 100 each time (100 → 200 → 300 …). Resets stage, gold, Guardian level, companions and gear; keeps skill tree, crystals and cosmetics |
| Ancient Shards          | Removed in 0.9.0 | Replaced by skill points from the Rebirth skill tree. Was: Earned per Rebirth from the stage reached; each Rebirth adds +20% all damage and +15% gold permanently |
| Ancient Relics          | Removed in 0.9.0 | Replaced by the Rebirth skill tree. Was: 10 relics bought with shards; each level raises one stat and costs more (cost growth 1.25) |
| Guardian Paths          | Done   | 6 paths, 48 nodes with prerequisites and Rebirth gates; skill points come from new highest stages (every 5) and each Rebirth |
| Familiars               | Done   | 10 familiars from boss eggs (25% per boss, always on milestone bosses); equip one for an active strike and a passive bonus |
| Offline progress        | Done   | Companion and familiar kills only, never bosses; capped at 8 hours plus relic and path bonuses; welcome-back summary; saved immediately so it cannot be credited twice |
| Save format version 3   | Done   | Migration from version 2 adds shards, rebirths, relics, familiars, eggs and paths |
| Balance                 | Tuned (sim playtest) | Engaged bot: ~78m to first Rebirth (guardian ~23m), R1 ~24% of R0; Tower at stage 30 clears ~29 floors; crystal shop reachable mid-first-run |

Not in Phase 4: achievements, quests and the Journal (Phase 5); Realm Trials, Void Trials and seasonal
events (Phase 6).

## Phase 5 — Expanded Content (done)

| Item                    | Status | Notes |
| ----------------------- | ------ | ----- |
| Quests                  | Done   | Three daily quests (UTC day) and three weekly quests (Monday UTC week) from fixed pools; progress resets at rollover and rewards are claimed for Realm Crystals |
| Achievements            | Done   | 39 achievements (13 families, three tiers each) derived from the state; unlocks are announced once and rewards are claimed in the Journal |
| Special monsters        | Done   | Six kinds appear on 2% of regular spawns with 3x HP and a distinct look. Defeat them for their reward, or they flee after 12 seconds |
| Companions              | Done   | 12 companions (six added), each with its own passive stat |
| Equipment sets          | Done   | 4 sets (two added: Emberlord and Starweave) |
| Journal and collections | Done   | Quests, achievements and counts for companions, familiars, relics and special monsters; unseen specials stay hidden |
| Save format version 4   | Done   | Migration from version 3 adds specials seen, achievements, quest periods and three stats |
| Balance                 | Untuned | Special, quest, achievement and companion numbers are first estimates and need simulation and playtesting |

Not in Phase 5: Realm Trials, Void Trials, seasonal events and the cosmetic shop (Phase 6).

## Phase 6 — Endgame and Events (offline parts done)

| Item                                | Status           | Notes |
| ----------------------------------- | ---------------- | ----- |
| Realm Trial                         | Done             | Unlocks at highest stage 10. 15 minutes. The main run is set aside and restored exactly when the trial ends. Pays 3 Realm Crystals per 10 stages reached |
| Void Trial                          | Done             | Unlocks at highest stage 40. 10 minutes. Monsters have 2x health and drop 3x gold. Pays 6 Realm Crystals per 10 stages reached |
| Trial rules                         | Done             | Rebirth and offline progress are paused during a trial. Trial stages never raise the main Best stage |
| Seasonal events                     | Done (two seasons) | Lantern Festival (1–12 Dec 2026). **Frostfall Christmas** (13 Dec 2026 to 7 Jan 2027, UTC): Snowflakes, four Christmas monsters and Krampus, a daily present, a 12-step reward track (Candy Cane Arc, Frostfall Border and Aura, title), snowfall and an event screen. Further seasons are entries in `src/content/seasons.ts`. Event monsters, Krampus and cosmetics use painted HD / FX art |
| Cosmetic shop                       | Done             | Six slash trails for Realm Crystals. Cosmetics only; no combat effect |
| Realm Exchange                      | Done             | Crystal sink: arcade refill, mana surge, key bundles, fortune pull, stage skips. Crystals persist through Rebirth; trails stay optional Looks |
| Relic Vault                         | Built, closed | Spins win Vault Guardians (Ascendant–Absolute), looks only, no combat power. Paid in Vault Sigils, which nothing awards yet; the real-money checkout that would sell them is not built |
| Save format version 5               | Done             | Migration from version 4 adds trial state, trial records, the last trial result and cosmetics |
| Balance                             | Tuned (sim playtest) | Full-game pass (Dec 2026): 25-day sims of every play style. Towers re-paced (Normal 100 ≈ 10 h, Hard 100 ≈ 37 h, Mythic 100 long-term), rising Ascension goal, Evolutions cost crystals, Christmas track ≈ 28 h of play. Device playtesting still welcome |
| Accounts and cloud saves (Supabase) | Done             | See "Cloud saves and sign-in" below |
| Guilds                              | Done             | Weekly **Guild Raids** (four rotating Raid Bosses, tiers, 3 attempts a day, Raid Medals and Raid Shop; migration 0007) and the guild Rift race |
| Real-money purchases                | Not built        | Disabled until explicitly approved |

## After Phase 6 — owner requests

| Item                    | Status   | Notes |
| ----------------------- | -------- | ----- |
| Worn armor and held weapons | Replaced | Superseded by playable Guardians (0.64.0): gear is stats only. The armor paintings live on as Guardians |
| Gear Dust, upgrades, loadouts, Codex | Done | Salvage, +10 upgrades, auto-salvage, chest pity, 3 loadouts, set tracker, Codex with milestone chests; see CHANGELOG "Gear systems" |
| Balance pass            | Done     | 100-game sweep (`scripts/balance/sim100.ts`): taps scale with companions, Rebirth preview, chest reminder, Codex by rarity, endless Mythic Tower; see CHANGELOG |
| Rift Runs (roguelike)   | Done (3 stages) | Opens after the first Rebirth. Ten Rift Bosses, Deep Rift, 105 Boons and 15 fusions, events, mastery, Practice; Heat, weekly mutator, Daily Rift, challenges, Boon codex, run cards, boards and guild Rift race (`supabase/migrations/0005_rift.sql`). Painted enemies, bosses and fight icons |
| Painted chest art       | Done | Drop `<tier>.webp` and `<tier>-open.webp` in `public/assets/ui/chests/` and list the tier in its `manifest.json` |
| Gift codes              | Done     | Owner-made codes in Supabase give sigils, crystals or keys once per account; see CHANGELOG 0.66.0 |
| Playable Guardians      | Done     | 3 starters, 12 earned, 7 Vault; livelier animation; see CHANGELOG 0.64.0. More Guardians: `art-src/guardians/` |
| Boss tells and parry    | Done     | Stage bosses wind up a parryable blow from stage 5; see CHANGELOG 0.59.0 |
| Cloud saves and sign-in | Done     | Guest play stays local; email-link or Google sign-in syncs the save through Supabase; see CHANGELOG 0.60.0 |
| Daily reward and streak | Done     | 7-day streak, one claim per UTC day; see CHANGELOG 0.61.0 |
| Today page and next goal | Done | One page for every daily/weekly task; goal banner under the realm name |
| 28-day calendar, weekend boosts, Guardian stars | Done | Save version 44; see CHANGELOG |
| World Boss weekends | Done (needs migration 0013) | One shared health bar for every player on Saturday and Sunday (UTC) |
| iPhone reminders | Done (next app build) | Local notifications, off until the player turns them on |
| Realm stories | Done (pictures optional) | Journal Stories tab; painted pictures from Cursor when ready |
| Leaderboard             | Done     | Best stage and Rebirths, public names, needs sign-in to join |
| Leaderboard hardening   | Done     | `supabase/migrations/0006_hardening.sql`: the board can't be ahead of the player's cloud save, growth is limited to what play allows, Rift scores need a believable run time, rate limits. Still client-reported, so not fully cheat-proof |
| Late-game realms | Done | Clockwork Depths, Bloodmoon Reach, Dreaming Garden, Obsidian Throne (stages 1001-1400 on the first pass), painted |
| Companion Evolutions | Done | Awakened (level 500) and Transcendent (level 1500) forms for all 12 companions, permanent; code-drawn aura until evolved paintings land |
| New companions (Aurelion, Veyra, Malachar) | Done | Tiers 12–14 with new passives (ability duration, max mana, offline cap), Arena kits, evolutions and painted art |
| Arena (PvP mode) | Done (bots) | A 4-versus-4 mode of its own: Guardian + 3 companions with Arena-only kits (role, passive, ultimate). Taps charge ultimates, tapping a glowing fighter casts. Level-synced stars, Elo rating, leagues, 10 fights a day, Arena Tokens and shop. Opponents are bots |
| Guardians from every mode | Done | 28 more Guardians (50 in all): Arena gladiators, Tower, Rift, Corruption, Bestiary, campaign and Vault. Painted |
| Guardian Arena kits | Done | Each of the 50 Guardians has its own role, passive and ultimate, balanced to 44–54% in mirror matches |
| Guardian collection rewards | Done | Milestones at 10–50 Guardians owned: crystals, three titles and the Pantheon Border; Arena kits shown on every Guardian card |
| iPhone app (Capacitor) | Built; Apple account and TestFlight steps in docs/APP_STORE.md | Built-in game, Sign in with Apple, native Google sign-in, vibration; cloud build on GitHub Actions |
| Google Play (Trusted Web Activity) | Web side ready; store setup in docs/GOOGLE_PLAY.md | Manifest, maskable icon, screenshots, service worker and offline screen; asset links once Play gives fingerprints |
| Arena challenges, match history, Arena-only cosmetics | Done (challenges need migration 0010) | Practice fights against a chosen player by board or code; last 20 fights listed; title, weapon trail and aura in the token shop |
| Arena online opponents | Done (needs migration 0009) | Signed-in players post teams; offers use real players' saved teams near your rating (played by the Arena AI), bots otherwise; defence records; season board |
| Arena seasons | Done | Monthly seasons with soft reset, rewards by best league (tokens, titles, Champion's Laurel border), weekly token rewards |
| Corruption (endgame) | Done | Past stage 1400 each loop is a Corruption tier. Every corrupted realm has one of 8 rotating Blights (Ironhide, Hollow Pact, Regrowth, Hastened Doom, Elite Horde, Gilded, Glass, Colossi). First Realm Guardian win per tier and realm earns a Seal (×1.1 realm damage each); corrupted guardians pay extra crystals and kills count double in the Bestiary. Hub menu |
| Monster Bestiary | Done | A page per realm monster and realm boss (84). Kills raise five ranks (Discovered to Mythic); each rank above Discovered adds 2% damage against that realm (up to +48%), and new ranks pay Realm Crystals. Hub menu |
| Ascension | Done | Second prestige at 12 Rebirths: Ascension Stars, six Constellations, an Ascendant skill per path; see CHANGELOG |
| Guilds and Guild Raids | Done | Up to 20 members, open or invite code. Guild Raids replaced the passive weekly guild boss (see CHANGELOG) |
| Mythic Tower and weekly race | Done | Opens at Hard floor 50; race prizes paid the following week |
| Livelier fights (1.2) | Built, waiting for the owner's playtest | Combo and Fury, weak points, Elites, realm boss tricks, Companion Teams, new quests. Expeditions were considered and declined by the owner |
| A better first hour (1.2) | Built, waiting for the owner's playtest | Tutorial by doing, step-by-step menu, first celebrations, what is waiting, rating prompt (needs an app build), session labels |
| Bug reports and play analytics | Done | Read them in Supabase's Table Editor (`reports`, `events`) |
