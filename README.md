# Tap Guardians

A 2D fantasy idle action RPG set in **the Shattered Realm**. Tap to strike monsters, collect gold,
level up your Guardian, defeat a boss every ten monsters and push through ten realms.

The current build includes **Phases 1 to 6** of the master brief, except the parts that need a server:
the playable core, progression, permanent progression, expanded content, the Tower, a seasonal
event and a cosmetic shop. See [`GAME_DESIGN.md`](GAME_DESIGN.md) for the full master brief and
[`ROADMAP.md`](ROADMAP.md) for what is done, untuned and not built.

## What you can do in this build

- New players get a short four-step tutorial on first launch (replay it from Settings).
- One Guardian wears plain clothes until you equip gear; the Equipment screen shows a live paper doll.
- Tap the monster to attack. Every accepted tap swings the Guardian with painted attack frames,
  damages the monster immediately, shows a slash, sparks and a floating damage number, makes the
  monster recoil, and plays a sound. Higher sword tiers flash brighter. Bosses slam onto the field
  with telegraphs on their abilities. Critical hits (6% base chance, x2.5) hit harder and shake the
  screen. Taps made in the brief gap between monsters are buffered (up to three) and land on the next one.
- Defeat 10 regular monsters to bring out the stage boss. Bosses must be beaten within 30 seconds.
  Win and you advance a stage; lose (or press **Retreat**) and you go back to farming until you
  press **Fight Boss**, or until auto-challenge retries for you after 5 more defeats.
- Spend gold on Guardian levels with **x1 / x10 / x100 / MAX**. Every 10 levels multiplies damage,
  and levels 25, 75 and 150 upgrade the sword's look.
- Six Guardian abilities (Rally Cry, Meteor Storm, Spirit Barrage, Frenzy, Treasure Sense and Titan's Might) are bought with gold in the scrolling list on the Guardian tab. Each one
  unlocks at a Guardian level (5 up to 80), starts at level 1 once learned and can be raised to level 100: higher
  levels strengthen the effect, last longer and recharge faster, for a little more mana. Spirit Barrage taps for you
  for several seconds and makes those taps hit harder; Settings also has an Auto tap toggle for steady idle swings.
  A full mana bar pays for one cast of every ability, and it does not refill a second full cast by the time they come off cooldown. Learned abilities appear as
  buttons above the tabs. A Rebirth resets abilities along with the Guardian level.
- Travel through ten realms (Hollowwood, Crystal Expanse, Frostveil, Ashen Wastes, Drowned Kingdom,
  Endless Void, Gilded Dunes, Stormspire, Venom Marsh, Celestial Citadel), each with its own backdrop, particles, music key, five monsters and a boss. Every
  realm lasts 100 stages (1000 in all) and every stage within it has its own look and monster lineup, with
  an Elder boss every 10 stages. The last stage of each realm (100, 200, 300 and so on) is a Realm Guardian: a
  larger, tougher "Ascendant" boss with 45 seconds on the clock that pays a small handful of rare Realm Crystals. Beating
  it opens the next realm. After stage 1000 the realms repeat at higher difficulty.
- Settings: music and effects volume, music style (realm themes, chiptune, orchestral, synthwave, lo-fi, cathedral organ, calm, music box), a track picker for 16 composed songs, and a Real recordings style with 8 CC0 tracks, coin sound switch, auto boss challenge, screen shake, reduced effects, damage
  numbers, number format (letters `1.5aa` or scientific `1.5e33`), manual save and a full account reset
  (Danger zone, with a confirmation) that wipes everything and starts a new Guardian.
- Progress saves automatically on this device (every 15 seconds, after purchases, stage changes and
  settings changes, and when the tab is hidden or closed).

Companions, equipment and the Rebirth skill tree are playable. Recruited companions
gather in a small party (up to the six highest-tier recruits are drawn; all of them still fight) at the foot of the battlefield (monster large and centred above, Guardian in the middle of the party) and attack the monster on their own: melee allies lunge and slash,
ranged and magic allies fire projectiles. Rebirth is done from the Skills screen (the tab appears once stage 100 is reached) but only after you defeat the
stage 100 Realm Guardian, so reaching stage 100 is not enough. It earns skill points for the Rebirth skill tree (15 points
at stage 101, plus more for every stage past that). The first climb to stage 100 is a long session (about 70–90 minutes of engaged tapping in sims),
with the Realm Guardian as a real fight rather than a brick wall. Every Rebirth makes the next run
faster: stronger permanent damage and gold bonuses, a later starting stage and a purse of
starting gold, plus more skill points from the tree. A Rebirth is a hard reset: it wipes your equipment, inventory,
fragments and chest keys as well as stage, gold, companions and abilities. You keep Realm Crystals (for the Shop
Exchange), and only your
skill points, every skill you have unlocked, your cosmetics and your records. The tree is locked until your first Rebirth, its upgrades are expensive
and permanent, and the strongest nodes need several Rebirths. Progress continues offline for up to
8 hours (companions only; bosses are never fought offline).

The Arcade page, opened from the menu button in the top bar, holds four full-screen mini-games for the moments between taps: Gem Rush, Meteor Dash, Rune Echo and Perfect Strike.
Each play costs one of five energy (one comes back every 2.5 minutes, also while you are away). Results pay
gold that scales with your stage, and strong runs pay Realm Crystals.

The Journal page, also opened from the menu button, holds daily and weekly quests, 36 achievements and your collection. Special monsters
(two in a hundred regular spawns) are rare, have their own rewards, and flee if you do not defeat them
in time. Companions now number 12 and there are four equipment sets.

The Tower tab holds two climbs of 100 floors each: Normal (unlocks at stage 10) and Hard (unlocks
once Normal floor 100 falls). Every floor is one enemy from a different realm, fought against a timer
with your main Guardian, companions and abilities; the lineup walks all ten realms and then repeats,
and floor 100 is a finale boss. The first clear of a floor pays a permanent damage bonus; Realm Crystals only drop on
every tenth floor (and the finales). Every tenth floor also adds a chest key. The climb is not saved: run out of time and you simply
start again from your next floor. Your main run is paused meanwhile. The Normal finale is Vaelkrath,
The Thronebreaker (HD painted attack frames), a three-phase boss with five abilities (King's Wrath, Shattered Dominion, Soul Tax,
Royal Judgment, Unbroken Will) and a Last Stand below 15% health, six unique abilities in all. It has five times
the health of floor 99's monster, a 120-second clock, casts every 10 to 15 seconds and a Very Hard rating. Defeating him the first time pays 25
Realm Crystals, 5 chest keys, the locked mythic Thronebreaker's Crown (never a random
drop) and the title The Thronebreaker, shown in the Journal, and unlocks Hard. The Hard finale is Nhal'Zeroth
(working name), a four-phase boss with seven abilities and a last stand, The End of All Things, below 10% health,
eight unique abilities in all. It has twelve times the health of floor 99's monster, a 180-second clock, casts every
7 to 12 seconds and an Extreme rating.
Its abilities are Reality Collapse (all player damage down 30% for 5 seconds), Temporal Prison (companion attacks
frozen for 3 seconds), Companion Banishment (one random companion cannot strike for 10 seconds), Devourer
of Magic (drains 35% of mana), Primordial Seal (four seals that each take five hits), Echoes of Oblivion (three
shadows that take three hits each; each living shadow drains 2% of mana every 4 seconds), and Eternal Rebirth
(restores 10% health once, on the first lethal blow in the Oblivion phase). Its phases are The Awakening (100-75%),
Beyond Reality (75-50%), The Eternal Hunger (50-25%) and Oblivion (25-0%). The first clear pays 60 Realm Crystals,
10 chest keys, the locked
mythic Heart of Eternity (never a random drop), the title Conqueror of Eternity, and three exclusive cosmetics that
are never sold: the Eternity Aura (animated ring around your Guardian), the Eternity Border (animated portrait frame)
and Oblivion's Edge (a violet slash colour). Exclusive cosmetics are worn from the Shop. The Shop sells cosmetic
slash trails for Realm Crystals, and the Realm Exchange spends crystals on useful buys — key bundles, arcade
energy, mana refills, free chest pulls and stage skips. Crystals persist through Rebirth. The Relic Vault holds twenty exclusive five-piece sets across four rarities
above Divine (Ascendant, Primordial, Eternal, Absolute); enter it from the Shop, spin the lock, and open 1, 3
or 5 pulls for Realm Crystals (real-money Relic Chests are not enabled). Vault pieces never drop from normal
loot. The Lantern Festival (1 December 2026 to 10 January 2027, UTC) doubles the chance of special monsters and
is the only time its Lantern Arc can be bought.

The menu button in the top bar opens Journal, Arcade, Shop and Guilds; the bottom bar keeps the Guardian, Companions, Equipment, Skills and Tower tabs.
Guilds and Realm Raids appear as **locked** entries because they need online accounts, which need a
server that this build does not include. No real-money purchases exist.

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
| `npm run test:e2e`    | Playwright browser tests (mobile portrait + desktop) against an `e2e` build on port 4319 |
| `npm run build`       | Type check, then production build into `dist/`                     |
| `npm run build:e2e`   | Build with the read-only test hooks into `dist-e2e/` (published builds leave them out) |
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
- **Vercel**: import the GitHub repository at vercel.com/new. `vercel.json` already sets the Vite preset,
  `npm run build` and the `dist` output, so no other settings are needed. Add your own domain under the
  project's *Settings → Domains*.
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
legacy/         the earlier "Shatterborn" prototype code, kept for reference (not built); its image assets live on branch cursor/legacy-assets-26d7
```

More detail: [`ARCHITECTURE.md`](ARCHITECTURE.md). Asset sources and licences:
[`ASSETS.md`](ASSETS.md). Contributor and agent rules: [`AGENTS.md`](AGENTS.md).
