# Roadmap

Phases follow section 26 of [`GAME_DESIGN.md`](GAME_DESIGN.md). Each phase is built, tested and
documented before the next one starts. Phases 3 to 6 were built in one session at the owner's
request; their numbers are untuned and need playtesting on real devices.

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
| Rebirth                 | Done   | Offered from stage 60. Resets stage, gold, Guardian level and companions; keeps equipment, familiars, relics, paths, shards and records |
| Ancient Shards          | Removed in 0.9.0 | Replaced by skill points from the Rebirth skill tree. Was: Earned per Rebirth from the stage reached; each Rebirth adds +20% all damage and +15% gold permanently |
| Ancient Relics          | Removed in 0.9.0 | Replaced by the Rebirth skill tree. Was: 10 relics bought with shards; each level raises one stat and costs more (cost growth 1.25) |
| Guardian Paths          | Done   | 6 paths, 48 nodes with prerequisites and Rebirth gates; skill points come from new highest stages (every 5) and each Rebirth |
| Familiars               | Done   | 10 familiars from boss eggs (25% per boss, always on milestone bosses); equip one for an active strike and a passive bonus |
| Offline progress        | Done   | Companion and familiar kills only, never bosses; capped at 8 hours plus relic and path bonuses; welcome-back summary; saved immediately so it cannot be credited twice |
| Save format version 3   | Done   | Migration from version 2 adds shards, rebirths, relics, familiars, eggs and paths |
| Balance                 | Tuned (live pass) | First-climb HP/gold softened; Rebirth damage/gold/skill points and offline efficiency raised; still wants device playtesting |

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
| Seasonal events                     | Done (one season) | Lantern Festival, 1 Dec 2026 to 10 Jan 2027 (UTC): special monsters twice as likely and the Lantern Arc sold. Further seasons are entries in `src/content/seasons.ts`. Seasonal monsters and equipment are not built |
| Cosmetic shop                       | Done             | Six slash trails for Realm Crystals. Cosmetics only; no combat effect |
| Save format version 5               | Done             | Migration from version 4 adds trial state, trial records, the last trial result and cosmetics |
| Balance                             | Tuned (live pass) | Tower floors get more time and a gentler stage curve; milestone crystal dump cut to 3× so quests/guardians stay central; arcade crystal thresholds eased. Trials and cosmetics still want live playtesting |
| Accounts and cloud saves (Supabase) | Not built        | Needs a server and server-side validation before any competitive feature |
| Guilds and Realm Raids              | Not built        | Need accounts and a server. The tab stays locked and says so |
| Real-money purchases                | Not built        | Disabled until explicitly approved |
