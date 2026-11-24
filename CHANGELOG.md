# Changelog

All notable changes to Tap Guardians. Dates are in UTC.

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
