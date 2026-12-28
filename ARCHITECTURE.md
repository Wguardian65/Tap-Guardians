# Architecture

Tap Guardians is a TypeScript + Vite web game. Phaser 3 renders the battlefield (WebGL, with
automatic Canvas fallback); an HTML/CSS layer renders the interface on top of it. Game rules live in
a render-free simulation that both layers read from.

```
           ┌──────────────── browser ────────────────┐
 input ──▶ │ Phaser BattleScene     HTML/CSS GameUI  │ ◀── clicks on HUD / panels
           │      │  ▲                  │  ▲        │
           │ tap()│  │sim events   calls│  │reads   │
           │      ▼  │                  ▼  │        │
           │        GameController (fixed step,     │
           │        autosave, lifecycle, audio)     │
           │                 │                      │
           │          GameSimulation ◀── balance.ts, formulas.ts, content/
           │                 │                      │
           │          SaveManager ──▶ StorageAdapter (localStorage) ◀── CloudSync (Supabase, optional)
           └─────────────────────────────────────────┘
```

## Layers

| Folder             | Responsibility                                                                 | May import            |
| ------------------ | ------------------------------------------------------------------------------ | --------------------- |
| `src/core`         | `Decimal` helpers, number formatting, typed event emitter, seeded RNG          | break_eternity.js     |
| `src/config`       | `BALANCE`: every tunable number (stage size, timers, curves, limits)           | –                     |
| `src/content`      | Realm and monster definitions (names, palettes, features, music key)           | core                  |
| `src/economy`      | Pure formulas: HP, gold, Guardian damage, costs, bulk-buy quotes, milestones   | core, config          |
| `src/combat`       | Tap damage rolls, tap rate limiter                                             | core, economy         |
| `src/simulation`   | `GameState` and `GameSimulation`: spawning, damage, kills, rewards, bosses     | all of the above      |
| `src/persistence`  | `StorageAdapter`, versioned save envelope, validation, migration, backups     | core, simulation types|
| `src/game`         | `GameController`: owns the simulation, fixed-step clock, autosave, lifecycle   | everything non-visual + audio |
| `src/audio`        | Procedural Web Audio sound effects and generative music                        | –                     |
| `src/rendering`    | Procedural textures, part-based rigs, actors, effects, layered battlefield     | Phaser, content       |
| `src/scenes`       | Phaser scenes wiring simulation events to rendering and audio                  | everything            |
| `src/ui`           | HTML/CSS interface (HUD, panels, settings, banners)                            | game, simulation types|
| `src/input`        | Browser gesture guard (no scroll, zoom, selection or context menu)             | –                     |

The simulation layers (`core` through `persistence`) never import Phaser or touch the DOM, which is
what makes them unit-testable in Node and reusable for future server-side validation.

## Simulation

- `GameSimulation.tick(dt)` advances spawn/death phases and the boss timer. `GameController.update`
  calls it with a fixed 1/30 s step, at most 8 steps per frame, and drops frames longer than 0.25 s,
  so behaviour does not depend on frame rate and a backgrounded tab cannot cause a catch-up spike.
- `tap()` is rate-limited (token bucket, 20 taps/second) and only lands on a monster in the `alive`
  phase. A monster's `rewarded` flag guarantees its gold is paid exactly once; dying monsters ignore
  further damage.
- Stage flow: `monstersPerStage` (10) regular kills → boss with `bossTimerSeconds` (30). Victory →
  next stage (new realm every 10 stages, each adding an extra HP step; after stage 60 the six
  realms repeat as HP keeps rising).
  Timeout or retreat → `bossFailed` farming; the player can press Fight Boss at any time, and with
  auto-challenge on, a retry starts after `autoBossRetryKills` (5) farmed kills.
- Events (`monsterSpawned`, `monsterDamaged`, `monsterKilled`, `monsterDespawned`, `bossStarted`,
  `bossFailed`, `stageAdvanced`, `guardianUpgraded`, `checkpoint`) are the only way presentation
  learns about changes.
- `setModifiers()` accepts multipliers (tap damage, all damage, gold, crit) so that future systems —
  equipment, relics, paths, companions — can plug into damage and rewards without changing the
  formulas' call sites.

## Economy and numbers

All economy values are `Decimal` (break_eternity.js), so values far beyond `1e308` work. Formatting
(`src/core/format.ts`) uses K, M, B, T, then `aa`…`zz`, then scientific notation, and always
truncates (it never rounds up, so a displayed balance is never higher than the real one). Bulk
purchases sum exact per-level costs for up to 1000 levels and use the geometric-series closed form
beyond that; `MAX` finds the largest affordable count without overshooting.

## Saves

`SaveManager` writes a JSON envelope `{ game, version, savedAt, checksum, data }` through a
`StorageAdapter` (`LocalStorageAdapter` in the browser, `MemoryStorageAdapter` in tests; a
Supabase adapter can implement the same interface later). On load it validates every field,
migrates older versions through the `MIGRATIONS` table, falls back to the rolling backup if the
primary save is unreadable, and quarantines corrupt data under `tap-guardians.save.corrupt.*`
(keeping at most three). The checksum detects accidental corruption only; local saves are not
tamper-proof. Saves happen on purchases, stage changes, boss results and settings changes
(debounced), every 15 seconds, and when the page is hidden or closed — never on every tap.

### Cloud saves (`src/cloud`)

Optional, and on only when the build has `NEXT_PUBLIC_SUPABASE_URL` plus a public key
(`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `_ANON_KEY`), which the Vercel Supabase integration
provides; `vite.config.ts` exposes only the `NEXT_PUBLIC_SUPABASE_` prefix. No SDK: `supabase.ts`
calls Supabase Auth (email sign-in link, Google, token refresh) and the REST API with `fetch`.
The session is kept in localStorage under `tap-guardians.auth`.

The local save stays the source of truth while playing; guests never touch the network.
`CloudSync` uploads the exact local save text to the `saves` table (one row per player, created by
`supabase/migrations/0001_saves.sql`, guarded by Row Level Security) about every 45 seconds after
a save and when the page is hidden. Each upload names the revision (`rev`) it replaces, so a device
holding an old copy can never overwrite newer progress: it gets a "Which progress?" choice instead.
A new device, or one not tapped since its last sync, takes the cloud copy without asking.
Taking a cloud copy writes it as the local save (the old one moves to the backup slot) and reloads
the page. Cloud saves are not tamper-proof either: a player can edit their own row.

`Leaderboard.ts` reads the public `leaderboard` table (no sign-in needed) and, after each successful
cloud sync, updates the player's own row with their best stage and Rebirths once they have picked a
name. Like the save, those numbers come from the player's device, so the board is for friendly
competition, not prizes.

Public names (leaderboard and guild names, the only text players write that others see) pass
`src/content/nameFilter.ts` in the game and the same lists in `public.tg_name_blocked`
(`supabase/migrations/0012_moderation.sql`), which triggers check on every save. `src/cloud/Moderation.ts`
reports a player or guild name (`report_player`, `report_guild`; the third different reporter gets it
replaced by "Guardian 1a2b3c" / "Guild 1a2b3c", reports kept in `name_reports`) and keeps a device-only
list of hidden players: `moderation.displayName` shows them as "Hidden player" and
`GameController.refreshArenaOnline` leaves their Arena teams out. `src/ui/moderationUi.ts` is the
row button and panel used by the Leaderboard and the open-guild list.

## Interface screens (Shop, Journal, Companions, Settings, Leaderboard, event)

Screens with several parts use the Equipment tab style (`.equip-tabs` / `.equip-tab`, one `hidden` section each):
the Shop (`ShopPanel`: Offers in the iPhone app, Exchange, Vault, Looks, Exclusive), the Journal (`JournalPanel`:
Quests, Achievements as one card per family, Collection, Titles) and Settings (`GameUI.settingsPanes`: Account,
Sound, Gameplay, More; `openSettings('account')` from sign-in buttons). The Companions tab keeps recruitable
companions in the roster and the rest as silhouettes under "Coming up" (`CompanionsPanel.layout`). The Leaderboard
puts the top three on a podium and pins the player's own row. Report / Hide on other players' names is
`src/ui/moderationUi.ts`. Styles for these live in `src/ui/shopJournal.css` and `src/ui/redesign.css`, loaded last.
Painted pictures set through a CSS custom property must use an absolute URL (`new URL(url, document.baseURI)`): a
relative `url()` inside a variable resolves against the stylesheet, not the page.

## Daily play: Today, goals, World Boss, reminders

`src/ui/panels/TodayPanel.ts` gathers every daily and weekly task from the main simulation (plus Guild Raid and World
Boss rows loaded from the server when Today opens) and routes each Go button through `GameUI.goFromToday`. Goals are
content (`src/content/goals.ts`); the HUD banner and Today share `goalFor`. After a lost boss fight
`src/simulation/advice.ts` picks one step (read-only). Weekend boosts (`src/content/weekend.ts`) multiply kill gold and
key chances in the simulation; Guardian stars and the 28-day calendar live in the save (version 44). World Boss
attempts reuse the Guild Raid fight (`startRaid` with an attempt id prefixed `wb:`); `src/cloud/setup.ts` sends their
points to `finish_world_boss_attempt` instead of the guild raid and pays finished weekends once
(`payWorldBossTiers`). Reminders (`src/game/reminders.ts`) replace the phone's pending local notifications each time
the game goes to the background and clear them when it returns, through `window.__tgNative.notify`. Realm stories are
content (`src/content/realmStories.ts`) shown in the Journal's Stories tab.

## Rendering

- **Resolution.** The logical world is 720 units wide; its height follows the device aspect ratio
  (1280 at 9:16). The canvas is rendered at device pixel ratio (capped at 2) and the camera zoom
  maps world units to pixels. On wide screens the game sits in a centred portrait column (max
  aspect 0.6), so the battlefield is never stretched.
- **Realm backdrops.** Each realm is drawn from one painted 1080x1920 image (`public/assets/backgrounds/<realm>.jpg`) with a baked
  light-shaft and vignette pass, drifting fog, ambient particles and a slow breathing zoom (`Battlefield`). Companions use the
  fallback standing positions. The older layered scenes below are switched off by `LAYERED_SCENES` in
  `src/rendering/art/backgrounds/index.ts` and can be turned back on there.
- **Layered realm scenes (off).** Each realm is a stack of layers (sky, scenery, platforms, effects) described in
  `src/rendering/art/backgrounds/scenes.json` and drawn by `SceneBackdrop`. Animated, every layer is its own
  object and moves (bob, sway, pulse, breathe, drift, flow). With the "Animated backgrounds" setting off,
  the non-moving layers are baked once into a single canvas texture and nothing updates. The scene also lists
  six companion perches in design space; a perch on a bobbing layer reports that layer's current offset and
  `BattleScene` applies it to the companion as a delta each frame. Realms without a scene use the flat image.
- **Procedural art.** All characters and monsters are drawn at load time with Canvas 2D
  (`src/rendering/art`) in a cel-shaded style at 2x texture resolution, split into parts (head,
  torso, limbs, weapon, cape, wings, tail, orbiting shards…). Monsters are built from seven
  archetypes (beast, golem, treant, wraith, serpent, elemental, knight) plus feature flags
  (crystals, flames, icicles, coral, antlers, crown, wings, weapons…) and per-monster palettes.
- **Rigs.** `Rig` assembles parts into nested Phaser containers and animates them procedurally
  (breathing, sway, bobbing, orbiting, flicker). Actors layer attack, hit, death and entrance
  motion on top through per-part offsets and springs, so rapid taps never accumulate drift.
- **Playable Guardians.** `src/content/characters.ts` lists every Guardian: its painted body atlas
  (`public/assets/guardian/hd/guardian-<body>.webp`, five poses), an optional signature weapon held
  through `GUARDIAN_GRIPS` for bodies painted empty-handed, attack style, accent colour and unlock rule.
  `ownsGuardian` works out ownership from progress (stage, Rebirths, Tower clears and floors, bosses,
  best Arena rating, Rift best stage / wins / Heat, Corruption Seals, Bestiary pages at Bronze) plus the
  starter and the Vault Guardians stored in `cosmetics`. `ALL_GUARDIANS` holds every Guardian; those marked
  `pendingArt` (painting not delivered yet) are filtered out of `CHARACTERS`, so nothing in the game sees
  them until the flag is dropped. `loadoutForGuardian` turns a Guardian into
  what the renderers draw; equipped gear never changes the picture. The same loadout drives the
  battlefield actor (`GuardianActor`: breathing, squash and stretch, afterimages, dust, flinch and
  victory pose on top of the painted frames), the Equipment figure, the HUD portrait and the cards on
  the Guardians page and in the Vault.
- **Bendable painted figures.** A painted companion is one image drawn as a vertical
  Phaser `Rope` (`Rig` part flag `bend`). `rig.idleBend` (sway, ripple, breathing) and `rig.bend`
  (lean, whip, stretch from the actor) offset each strip row along the body, and
  `rig.bendAnchor()` follows a painted weapon point on the bent body. `strikeAnim.ts` holds the
  keyframed whole-body attacks, `FigureFx` adds the glow lights, floor glow and aura particles.
  Anchors (weapon tip, muzzle, glows) live in the figure's layout JSON. Their atlases are 512x512 so
  WebGL mipmaps them (`render.mipmapFilter`); non-power-of-two textures keep plain linear filtering.
- **Test hooks.** `window.__tapGuardians` (read-only state and layout probes) exists only on the dev
  server and in the `e2e` build mode that Playwright serves on port 4319; published builds drop it.
- **A new player's way in.** `src/game/firstSteps.ts` follows the main run: it pays first-time rewards and opens menu
  places through `GameSimulation` (`completeFirstStep`, `openMenuPlaces`), kept in `state.onboarding`. `src/ui/Tutorial.ts`
  is a non-blocking coach card that only watches that state; its "seen" flag stays in localStorage, outside the save.
  `src/ui/Celebration.ts` shows the big first moments, and `src/simulation/comingUp.ts` works out what will be waiting.
- `src/simulation/BattleFlow.ts` holds the combo, Fury, weak points and realm boss tricks of the main climb. It is on only
  with the `battleFlow` option, so the Rift and pacing tests run without it, and it is never saved. The scene decides whether
  a tap landed on the weak point and passes that to `tap({ weakPoint })`; the simulation checks one is showing. Content is in
  `src/content/battleFlow.ts` and `src/content/companionTeams.ts`.
- **Session labels.** `src/cloud/audience.ts` decides `platform` and `test`, added to every analytics event as it is sent.
- **Effects.** Damage numbers, coins, slash arcs and rings are pooled. Sparks, debris, souls and
  ambient realm particles use Phaser particle emitters. Reduced-effects mode lowers particle counts
  and motion.
- **Painted FX overrides.** `BootScene.preload` calls `queuePaintedFx` (`src/rendering/art/paintedFx.ts`),
  which loads `public/assets/fx/**/manifest.json` and queues listed WebPs. In `create()`,
  `ensureTexture` skips any key that already exists, so painted combat FX, trails (`fx-trail-*`),
  cosmetics (`fx-cos-*`) and barriers (`fx-barrier-*`) win over the procedural bake in `fxTextures.ts`.
  Missing files keep the drawn fallbacks. Soft / shadow / beam / fog / vignette stay procedural.
- **Replacing art.** Each actor reads a `RigBlueprint` (textures + part layout). To swap in painted
  or skeletal art later, provide a blueprint whose textures are loaded images (or replace the actor
  with a Spine/sprite-sheet actor that implements the same methods: `enter`, `hit`, `die`, `leave`,
  `update`, `center`, `contains`).

## Interface

`GameUI` builds the HUD with plain DOM elements and refreshes text at about 20 Hz, writing only
values that changed. The health bar also updates immediately on every damage event. The UI calls
controller methods (`buyGuardian`, `challengeBoss`, `updateSettings`…) and never mutates state
itself. It reports its top and bottom insets to the battle scene through `UiBridge`, so the
battlefield layout always fits the space between the panels, including safe-area insets on notched
phones.

## Testing

- `tests/unit` (Vitest, Node): formatting and extreme values, formulas and bulk purchases, the
  simulation (damage, single rewards, boss success/failure/retry, purchases), save round trips,
  corruption, backup recovery and migration, plus a pacing check of early progression.
- `tests/e2e` (Playwright, Chromium, mobile portrait 390x844 with touch and desktop 1440x900):
  loading, layout aspect, immediate tap damage, HUD not attacking, single rewards, upgrade
  affordability, boss retreat/retry/victory, reload persistence, corrupt-save recovery, locked
  panels and settings, unlocked Phase 4 tabs, the Rebirth gate, the Journal, and the Trials and Shop
  tabs. The page exposes a read-only `window.__tapGuardians` hook for these tests.

## Future integration points

- **Supabase**: cloud saves are in (see Saves). Add server-side validation before any competitive or
  multiplayer feature, since players can write their own save row.
- **Capacitor**: the build is a static site with relative paths and a web manifest, ready to wrap.
- **Party layout.** `BattleScene.layout` measures the battlefield between the top HUD and the ability bar. The front row stands `FEET_CLEARANCE_PX` above the bottom (clear of the fold arrow). Without a usable floating-island perch the companions stand in rings either side of the Guardian (`RING_SLOTS`, `RING_SCALE`, `RING_LIFT`). Their spacing comes from the measured sprite widths, so no companion covers the Guardian or the ring in front, and sizes shrink together only when the outer rings would leave the screen. The same layout runs with the menu open and hidden. At `ROOMY_HEIGHT` (menu hidden) the Guardian is drawn larger and monsters may grow up to `MONSTER_ROOMY_GROWTH`. `window.__tapGuardians.layoutReport()` returns every position for tests.
- **Companions** render as extra actors beside the Guardian. Their damage is queued in
  the simulation (`allyQueue`) and applied to the next live monster.
- **Special monsters** are rolled at spawn (`rollSpecial`), keep a `fleeTimer`, and resolve on kill
  or flee. They emit `specialFound` and `specialFled`, which drive toasts and the spawn banner.
- **Quests and achievements**: quest periods are keyed by UTC day and week and reset when the key
  changes. Achievements are computed from the state with metric functions; only claimed IDs are
  saved, and unlocks are announced once per session through an in-memory set.
- **Trials** are a snapshot over the run, not a second game. `startTrial` copies the run fields
  (`RunFields`: stage, highest stage, kills, boss flags, gold, Guardian level, companions, mana,
  inventory, equipped, abilities) into `state.trial.main` and resets them. `endTrial` restores them
  with `Object.assign`. Meta state (shards, relics, paths, crystals, quests,
  achievements, stats, cosmetics and trial records) is never in the snapshot, so it carries through.
  While a trial runs, `tickTrial` counts down in `tick`, `advanceStage` does not raise the main
  `highestStage`, `rebirthPreview` is blocked, `applyOffline` credits nothing, and Void multipliers
  apply in `spawnRegular` and `spawnBoss`.
- **Companion Evolutions.** `src/content/evolutions.ts` holds the tiers and the 24 evolved forms. `state.evolutions`
  is meta state (not reset by Rebirth or Ascension). `companionDps` and `companionPassive` in
  `src/systems/companions.ts` take the form, and `GameSimulation.evolveCompanion` spends gold and emits
  `companionEvolved`. `MonsterActor.setEvolution` draws the battlefield aura.
- **Arena.** `src/content/arena.ts` defines the companion Arena kits (15 companions) and turns `src/content/guardianKits.ts` into a kit for each of the 50 Guardians (`guardianKit`). Guardian kits are data: a role, stat changes, one passive effect and a list of ultimate steps, which `ArenaBattle.guardianUlt` runs and `describeGuardianPassive` / `describeGuardianUlt` put into words; `scripts/balance/guardianKits.ts` tunes each kit's `power` with mirror matches. The same file also has the stars,
  leagues, Elo, bots (`makeBot`, seeded), online opponents (`onlineOpponent`, `cleanOnlineTeam`), seasons (`arenaSeason`, `seasonReward`, `seasonResetRating`) and the token shop; tunables are `BALANCE.arena`. `GameSimulation.arenaSeasonTick` pays finished weeks and seasons; `setArenaPool` holds other players' teams (not saved) for `arenaOffers`. `src/cloud/ArenaOnline.ts` talks to `supabase/migrations/0009_arena.sql` (publish, opponents, report, board) and `0010_arena_challenges.sql` (`team` by challenge code; board rows carry ids). `GameController.startArenaChallenge` runs a practice fight that only `GameSimulation.recordArenaChallenge` records; ranked fights go through `finishArenaFight`, and both add to `state.arena.history` (last 20); `GameController.refreshArenaOnline` ties them together and the Arena simply uses bots when it is unavailable. `src/ui/arenaStage.ts` draws the fight: a canvas inside the Arena screen with each fighter's painted poses (guardian and companion HD atlases), driven by the overlay from `ArenaEvent`s; the DOM keeps the bars, numbers and tap targets on top.
  - `src/simulation/arena/ArenaBattle.ts` is the 4-versus-4 fight engine. It is deterministic per seed, stepped at
    `BALANCE.arena.stepSeconds`, with `tap()`, `cast(index)` and `ArenaEvent`s. Bots (and `auto` for simulations)
    charge with `BotSkill`.
  - `GameSimulation` keeps `state.arena` (meta, save v35) and offers `arenaLockReason`, `arenaTeam`, `arenaOffers`,
    `startArenaFight` (spends a daily fight, sets `pending`), `finishArenaFight` (rating, tokens, new offers) and
    `buyArena`.
  - `GameController` holds the running fight (`arena`), steps it in `update`, emits `arenaEvents` and records the
    result once. A fight still `pending` at boot counts as a loss.
  - The screen is `src/ui/ArenaOverlay.ts` with `src/ui/arena.css`: hall, team picker, fighter sheets, shop, fight
    and result. It is opened from the hub menu.
  - Synergies: `SYNERGIES` and `teamSynergies` in `arena.ts`, applied when `ArenaBattle` is built (`battle.synergies`).
  - Replays: `ArenaBattle.inputs` records `[step, kind, unit]`, and `ArenaReplay` feeds them back to a fresh battle with
    the same seed and teams. `state.arena.bestWin` (save v36) is set by `GameController` through `keepArenaReplay`.
  - Painted art group `arena` (league badges, `league-<id>`).
  - Balance tools: `scripts/balance/arenaSweep.ts` (kits and synergies) and `scripts/balance/arenaEasy.ts`
    (difficulty).

  Opponents are bots for now; an online version would save `arenaTeam()` snapshots to Supabase and fight them with the
  same engine and a server seed.
- **Corruption.** `src/content/corruption.ts`: past the first loop through the realms (stage 1400), each loop is a
  Corruption tier (`corruptionTier`). `blightOf(realmIndex, tier)` gives each corrupted realm one of the `BLIGHTS`, in a
  fixed rotation. Tunables are `BALANCE.corruption`. In the main game only (`corruptionEnabled`, off in
  `RiftSimulation`; never in the Tower or Raids):
  - `spawnRegular` and `spawnBoss` apply Blight HP, gold, boss timers and Elites (`elite` plus `tint`);
  - `applyDamage` applies tap, companion and crit multipliers and the Seal multiplier (`sealDamage`, cleared by
    `invalidate()`);
  - `tick` applies Regrowth;
  - Bestiary kills count `bestiaryKills` each;
  - a corrupted Realm Guardian win pays extra crystals and the first one per tier and realm adds a Seal to
    `state.corruptionSeals` (meta, save v34), emitting `corruptionSeal`.

  The UI is `src/ui/panels/CorruptionPanel.ts` and `src/ui/corruption.css` (hub menu), the HUD realm label, the realm
  banner, and `BattleScene.corruptionVeil`.
- **Monster Bestiary.** `src/content/bestiary.ts` lists a page for every realm monster and realm boss
  (`BESTIARY_ENTRIES`), with rank, damage and crystal helpers; tunables are `BALANCE.bestiary`. `state.bestiary`
  (kills and claimed rank per id) is meta state, kept through Rebirth and Ascension (save v33).
  `GameSimulation.killMonster` counts main-game kills (not seasonal, Tower, Raid or Rift, and not offline kills) and
  emits `bestiaryRank`. `applyDamage` multiplies damage by `bestiaryMultiplier(realmId)`, cached per realm and cleared
  by `invalidate()`. `claimBestiary` / `claimAllBestiary` pay crystals. The page is `src/ui/panels/BestiaryPanel.ts`
  with `src/ui/bestiary.css`, opened from the hub menu. It is separate from the Rift lobby's Rift Bestiary.
- **Ascension.** `src/content/ascension.ts` defines the Constellations. `GameSimulation.ascensionPreview`, `ascend`
  and `buyConstellation` hold the rules (tunables in `BALANCE.ascension`). Constellation levels feed
  `computeBonuses`; `starPower` and `starWealth` are doublings that `computeModifiers` applies as 2^n on top of
  everything else. Path nodes carry an `ascensions` requirement for the Ascendant node.
- **Guild Raids.** `src/content/raids.ts` defines the Raid Bosses (their fights reuse the Tower finale
  `BossFightDef` mechanics), the weekly rotation and the Raid Shop. `GameSimulation.startRaid` runs a timed attempt
  like a Tower climb (`state.raid`, never saved; `MonsterState.raid`). `endRaid` scores it with `raidPoints` and
  emits `raidEnded`. `src/cloud/setup.ts` sends the score with `Community.finishRaidAttempt` and pays cleared tiers
  with `payRaidTiers`. The server rules live in `supabase/migrations/0007_raids.sql`.
- **Seasonal events.** A season with an `event` (`SeasonEvent` in `src/content/seasons.ts`) runs its own currency,
  monsters, boss, daily present and reward track inside `GameSimulation` (`seasonEvent`, `seasonProgress`,
  `openSeasonPresent`, `claimSeasonMilestone`, `claimSeasonBonus`; tunables in `BALANCE.season`). Progress lives
  in `state.seasonEvent` and resets when a new season starts. The Rift sets `seasonalEvents = false`, and the Tower
  is skipped. `SeasonPanel` is the event screen. `Battlefield.setSeasonSnow` adds the snowfall.
- **Seasons and cosmetics.** `src/content/seasons.ts` defines dated seasons (UTC). `rollSpecial`
  multiplies the special chance by the active season's multiplier, which reads the injected clock.
  `src/content/cosmetics.ts` defines slash trails. `buySlashTrail` and `equipSlashTrail` live in the
  simulation, and the Guardian's slash colour is read from `cosmetics.equippedTrail` on each hit.
  `src/content/crystalShop.ts` defines Realm Exchange offers. `buyCrystalOffer` spends crystals on
  keys, arcade energy, mana, loot and stage skips; crystals persist across rebirth.
  `buyVaultSpins` spends Vault Sigils (`state.vaultSigils`, the Vault's own currency, from gift codes and purchases) for a
  pack of 1/3/5 spins. `src/content/vaultPrizes.ts` lists every prize (`VAULT_PRIZES`): the Vault Guardians and the
  aura, slash trail and held weapon of each of the 20 `VAULT_SETS` (built from `VAULT_SET_SPECS` in
  `src/content/vaultCatalog.ts`; auras and weapons are `EXCLUSIVE_COSMETICS` with `vault: true`, trails are
  `SLASH_TRAILS` with `vault: true`). `GameSimulation.vaultSpin` rolls a rarity (`rollVaultRarity`), forced to Eternal
  or Absolute when `state.vaultPity` reaches `BALANCE.guardians.vaultPityEvery - 1`, then one prize of it; duplicates
  pay sigils back. Completed sets add `vaultSetBonus` all damage each (capped) in `derive`. `vaultOdds.ts` publishes
  the same odds. A worn weapon (`cosmetics.heldWeapon`) replaces the signature weapon in `loadoutForGuardian` for
  bodies with `GUARDIAN_GRIPS`. Vault aura and trail textures are lazy (`setLazyPaintedFx` / `requestPaintedFx`).
  Gift codes (`src/cloud/GiftCodes.ts`, Settings) are the only way to get sigils for now: `redeem_gift_code` in
  `supabase/migrations/0004_gift_codes.sql` pays each account once and `GameSimulation.grantGift` adds the reward.
  `VaultOverlay` runs the door-spin reveal UI, the Guardian and set collections and the odds.
- **Equipment, relics, paths and rebirth** contribute to `BonusSources`, which
  `computeBonuses` and `computeModifiers` turn into `StatModifiers`.

## Gear systems (save v23)

Gear Dust, item upgrades (`Item.plus`, stats stored already upgraded), salvage, auto-salvage, chest pity, loadouts,
the Codex and new-item marks (`Item.fresh`) are simulation state on `GameState`; rules live in
`src/systems/equipment.ts` (`upgradeCost`, `applyUpgrade`, `salvageDust`, `bestUpgrades`, `codexBases`) and every
number in `BALANCE.gear`. New items enter the pack only through `GameSimulation.addToPack`, which marks them new,
records the Codex and counts stats. Chest rarity goes through `rollChestWithPity`. `openAllChests` opens every tier
and emits a single `chestOpened` with `opened` per tier.

## Balance sweep

`scripts/balance/sim100.ts` plays the real `GameSimulation` headless: `PROFILES` are ten playstyles (tap rate,
session length and offline breaks, spending, gear handling, Rebirth patience, Tower, Arcade, crystal spending), and
instance *n* plays profile `n % 10` with seed `1000 + n`, writing one JSON line of metrics (stage marks, walls,
Rebirths, tap share of damage, gear, Codex, crystals, Tower). Bundle it with esbuild for node and run
`node sim100.mjs <from> <to>`; `OVERRIDE='{"tps":12}'` runs a controlled variant of every profile on the same seeds.


## Rift Runs (save v25)

- `src/content/rift.ts`: Rift tuning (`RIFT`), `riftConfig()` (a copy of `BALANCE` with Rift stages), enemies,
  bosses, Boons, Guardian perks, doors, the shop and Essence upgrades.
- `src/simulation/RiftSimulation.ts` extends `GameSimulation`. It sets `rules` (`SimRules` in `GameSimulation.ts`):
  hooks for tick, bonuses, taps, damage, spawns, kills, stage changes, parries and boss timeouts. The base class
  calls them where they exist and is otherwise unchanged. Run state is `state.rift`; the lasting record is
  `riftProfile` on the main save.
- `GameController` holds `main` (always the main game) and `sim` (what is on screen). `enterRift`/`leaveRift` swap
  them and emit `modeChanged`; `GameUI` and `BattleScene` rebind to the new simulation. `saveNow` always writes the
  main save; the run goes to `RIFT_SAVE_KEY`. Code that reports or pays out (cloud, leaderboard, gift codes,
  telemetry) uses `main`.
- `src/simulation/rift/mechanics.ts`: every Rift Boss mechanic as plain rules (create, tick, guard, input). The
  Rift Sovereign wraps the others. Player inputs go through `RiftSimulation.riftInput`; the bot sweep and tests use
  the same entry point.
- Practice fights are `RiftSimulation.newPractice` states (`run.practice` set): never saved, nothing paid.
- Run kinds: `RiftSimulation.newRun(main, guardian, now, { mode, heat, mutator, challenge })`. Heat, the weekly
  mutator and challenges are rules inside `RiftSimulation` (`heatLv`, `mut`, `chal`). What a run offers is drawn by
  `pickRand` from the seed and a draw count (`counters.draws`), which makes the Daily Rift the same for everyone.
- Online: `src/cloud/RiftBoards.ts` calls `report_rift`, `rift_board`, `add_rift_stages` and `rift_guild_race` from
  `supabase/migrations/0005_rift.sql`; `GameController.reportRift` posts finished runs. Guild stages are batched in
  local storage and sent every minute.
- `src/ui/paintedArt.ts` and `src/ui/paintedIcons.ts`: optional painted WebP icons (Skills, Rift Boons, Tower, Journal,
  ranks, HUD, Arcade, Crystal Shop, cosmetics) with SVG fallbacks; manifests under
  `public/assets/ui/<group>/manifest.json`.
- `src/ui/panels/PathsPanel.ts`, `src/ui/skills.css` and `src/ui/skillIcons.ts`: the Rebirth & Skills screen (Rebirth
  card, path cards, drawn skill trees and the skill detail card). The stat and path glyphs are inline SVG.
- `src/ui/rift/RiftUI.ts`, `src/ui/rift/BossOverlay.ts` and `src/ui/rift.css`: the Rift button, lobby (Guardians and
  mastery, Essence upgrades, Bestiary and Practice, best runs), run strip, choice dialogs (Boons, shop, doors,
  events, Deep Rift), boss overlays, stamps and summary. `.mode-rift` on the shell hides main-game features during
  a run.

## Installable app and Google Play

`public/manifest.webmanifest` and `public/sw.js` make the game an installable web app; `src/main.ts` registers the service worker only in published builds (never in development or the `e2e` browser-test build). Google Play ships it as a Trusted Web Activity that opens the live site, verified by `public/.well-known/assetlinks.json`; see `docs/GOOGLE_PLAY.md`.

## iPhone app

`ios-app/` holds the Capacitor shell: `capacitor.config.json`, `src/native.ts` (the only code that imports Capacitor
plugins; bundled to `www/native.js` and loaded before the game), `scripts/prepare.mjs` (copies the root `dist/` into
`www/`) and `scripts/configure-ios.sh` (URL scheme, portrait, entitlements). The Xcode project is generated on each
build and not committed. The game talks to the phone only through `src/platform/native.ts` (`nativeApp()`,
`haptic()`), and native sign-in lives in `src/cloud/nativeAuth.ts`. Build and upload: `.github/workflows/ios.yml`,
`docs/APP_STORE.md`.


## In-App Purchases (iPhone app)

`src/content/storeProducts.ts` lists the products. `ios-app/src/native.ts` exposes StoreKit 2 (`@capgo/native-purchases`,
transactions left unfinished) as `NativeBridge.store`. `src/cloud/StoreService.ts` runs buy → `Purchases.verify`
(Edge Function `supabase/functions/apple-purchase`, which checks Apple's JWS and records the purchase) → finish with
Apple → `collect` (`pending_purchases()` → `GameSimulation.applyPurchase` / `revokePurchase` → save →
`ack_purchases()`). `state.purchases` remembers paid and refunded transaction ids so nothing is paid twice, and the
Supporter / Starter flags (`syncEntitlements` for Restore purchases). Refunds: `supabase/functions/apple-notifications`.
The service exists only when the app has the store bridge, so the web build has no purchase code path.
