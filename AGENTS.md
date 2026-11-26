# Instructions for agents and contributors

**Before changing the game, read [`GAME_DESIGN.md`](GAME_DESIGN.md) (the master brief) and
[`ARCHITECTURE.md`](ARCHITECTURE.md).** Then check [`ROADMAP.md`](ROADMAP.md) for the current phase.

## Ground rules

- `GAME_DESIGN.md` is the master brief. Do not edit it silently. If a change deliberately departs
  from it, record the decision and the reason in `CHANGELOG.md` (and in `ROADMAP.md` if it affects
  scope).
- Work phase by phase. Do not start a new phase until the user has tested and approved the
  current one.
- Do not create nonfunctional buttons or describe unfinished systems as implemented. Future
  features may appear only as clearly labelled locked panels.
- Preserve working features and established names (Guardian, Realm Crystals, Ancient Shards,
  Guardian Paths, Ancient Relics, and so on).
- Inspect the repository before changing it. Avoid destructive changes. `legacy/shatterborn` is an
  older prototype kept for reference; do not delete it without the user's approval. Its image assets
  were moved to branch `cursor/legacy-assets-26d7` to keep the shipped tree small and fully scannable.

## Code rules

- Keep simulation and presentation separate. `src/simulation`, `src/economy`, `src/combat`,
  `src/persistence`, `src/config` and `src/content` must not import Phaser or touch the DOM. The
  simulation emits events; scenes and the UI react to them and never write game state directly.
- Put every tunable number in `src/config/balance.ts` and every formula in `src/economy/formulas.ts`.
  Put content (realms, monsters, later companions, equipment and so on) in `src/content`.
- Use `Decimal` (break_eternity.js, via `src/core/bignum.ts`) for every economy value. Never convert
  gold, HP, damage or costs to native numbers for calculations; `toNumber()` is only acceptable for
  display ratios such as the width of a health bar.
- Simulation updates use the fixed step in `GameController.update`; do not advance game rules from
  render frame deltas.
- Saves: bump `SAVE_VERSION` and add a migration in `src/persistence/saveFormat.ts` whenever the
  saved shape changes. Add a round-trip test. Save after important transactions, not on every tap.
- The TypeScript config uses `erasableSyntaxOnly`: no `enum`, `namespace` or constructor parameter
  properties.
- Do not put secrets or service-role keys in client code. No real-money purchases during
  development. Do not make the repository public without the user's approval.

## Assets

- Art, animation and audio in Phase 1 are temporary. Label placeholders as such, keep them easy to
  replace, and record every asset's source and licence in [`ASSETS.md`](ASSETS.md).
- Do not copy Tap Titans (or any other proprietary) assets, characters, logos, music or exact UI.
- No emojis as stand-ins for monsters, characters, equipment or ability art.

## Before you finish a change

```bash
npm run typecheck
npm test
npm run build
npm run test:e2e   # needs: npx playwright install --with-deps chromium
```

Update `CHANGELOG.md`, and `ROADMAP.md` / `ARCHITECTURE.md` when scope or structure changes. Report
actual test results, including anything that could not run. Browser emulation is not a substitute
for testing on a real iPhone; say which one you did.
