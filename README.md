# Tap Guardians

A 2D fantasy idle action RPG set in **the Shattered Realm**. Tap to strike monsters, collect gold,
level up your Guardian, defeat a boss every ten monsters and push through six realms.

The current build includes **Phases 1 to 5**: the playable core, progression, permanent progression
and expanded content. Phase 6 (Realm and Void Trials, seasonal events, cosmetics) is next. See
[`GAME_DESIGN.md`](GAME_DESIGN.md) for the full master brief and [`ROADMAP.md`](ROADMAP.md) for what
is done and what is next.

## What you can do in this build

- Tap the monster to attack. Every accepted tap swings the Guardian's sword, damages the monster
  immediately, shows a slash, sparks and a floating damage number, makes the monster recoil, and
  plays a sound. Critical hits (6% base chance, x2.5) hit harder and shake the screen.
- Defeat 10 regular monsters to bring out the stage boss. Bosses must be beaten within 30 seconds.
  Win and you advance a stage; lose (or press **Retreat**) and you go back to farming until you
  press **Fight Boss**, or until auto-challenge retries for you after 5 more defeats.
- Spend gold on Guardian levels with **x1 / x10 / x100 / MAX**. Every 10 levels multiplies damage,
  and levels 25, 75 and 150 upgrade the sword's look.
- Travel through six realms (Hollowwood, Crystal Expanse, Frostveil, Ashen Wastes, Drowned Kingdom,
  Endless Void), each with its own backdrop, particles, music key, five monsters and a boss. After
  stage 60 the realms repeat at higher difficulty.
- Settings: music and effects volume, auto boss challenge, screen shake, reduced effects, damage
  numbers, number format (letters `1.5aa` or scientific `1.5e33`), manual save and reset.
- Progress saves automatically on this device (every 15 seconds, after purchases, stage changes and
  settings changes, and when the tab is hidden or closed).

Companions, equipment, familiars, Guardian Paths and Ancient Relics are playable. Rebirth from stage
60 earns Ancient Shards for permanent relics and path skills. Progress continues offline for up to
8 hours (companions and the equipped familiar only; bosses are never fought offline).

The Journal tab holds daily and weekly quests, 39 achievements and your collection. Special monsters
(two in a hundred regular spawns) are rare, have their own rewards, and flee if you do not defeat them
in time. Companions now number 12 and there are four equipment sets.

Guilds, Realm Raids, the Shop and accounts appear as clearly **locked** panels that name the phase
they arrive in. Realm and Void Trials, seasonal events and cosmetics are planned for Phase 6;
multiplayer and real accounts need a server, which is not part of this build.

## Run it

Everything runs in a cloud environment or any machine with Node.js 22.

```bash
npm ci                # install the exact locked dependencies
npm run dev           # dev server on http://localhost:4317
```

| Command               | What it does                                                        |
| --------------------- | ------------------------------------------------------------------- |
| `npm run dev`         | Vite dev server (port 4317) with hot reload                         |
| `npm run typecheck`   | TypeScript strict type check of the game, tests and configs         |
| `npm test`            | Vitest unit and gameplay-system tests                               |
| `npm run test:e2e`    | Playwright browser tests (mobile portrait + desktop, built game)    |
| `npm run build`       | Type check, then production build into `dist/`                     |
| `npm run preview`     | Serve the production build on port 4318                             |
| `npm run check`       | Type check + unit tests + build in one go                           |

First-time browser tests need a browser: `npx playwright install --with-deps chromium`.

Development helper: with `npm run dev`, open `/?gallery=0` … `/?gallery=5` to see every monster of
a realm animated next to the Guardian (tap one to see its hit reaction). This page is excluded from
production builds.

## Browser preview and deployment

- **GitHub Actions CI** (`.github/workflows/ci.yml`) installs locked dependencies, type-checks, runs
  unit tests, builds, and runs the Playwright suite on every push to `main` and on pull requests.
- **GitHub Pages** (`.github/workflows/pages.yml`) is ready but switched off. Pages on a private
  repository needs a paid GitHub plan, and the published site can be reachable by anyone with the
  link. To turn it on: *Settings → Pages → Source: GitHub Actions*, then add the repository variable
  `PAGES_ENABLED` = `true`. The build uses relative asset paths, so it works under
  `https://<user>.github.io/Tap-Guardians/`.
- Alternative without Pages: download the `dist` artifact from any CI run and serve it with
  `npx vite preview`, or run `npm run dev` in a Cursor Cloud agent.

## Saves

Saves live in this browser's `localStorage` (`tap-guardians.save`, plus a rolling backup). They are
**local only**: not cloud saves, not shared between devices, and not tamper-proof (the checksum only
detects accidental corruption). If the main save is unreadable the backup is restored; if both are
unreadable the bad data is set aside under `tap-guardians.save.corrupt.*` and a new game starts.

## Project layout

```
src/
  config/       balance values (stage size, boss timer, HP/gold/cost curves)
  content/      realm and monster definitions
  core/         big numbers, number formatting, events, seeded RNG
  economy/      all progression formulas
  combat/       tap damage rolls, tap rate limiting
  simulation/   render-free game state and rules (GameSimulation)
  persistence/  storage adapter, versioned save format, SaveManager
  game/         GameController: fixed-step clock, autosave, lifecycle, audio
  scenes/       Phaser scenes (Boot, Battle, dev Gallery)
  rendering/    procedural art, part-based rigs, actors, effects, battlefield
  audio/        procedural Web Audio sound effects and music
  input/        browser gesture guard
  ui/           HTML/CSS interface layer
tests/unit/     Vitest
tests/e2e/      Playwright
legacy/         the earlier "Shatterborn" prototype, kept for reference (not built)
```

More detail: [`ARCHITECTURE.md`](ARCHITECTURE.md). Asset sources and licences:
[`ASSETS.md`](ASSETS.md). Contributor and agent rules: [`AGENTS.md`](AGENTS.md).
