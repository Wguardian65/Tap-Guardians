# Shatterborn

**The realm may be broken. Your power is not.**

Shatterborn is a portrait idle action RPG for mobile and desktop web. Phase 2 adds stage progression, bosses, and character upgrades on top of the Phase 1 combat foundation.

## Stack

- Phaser 3 (CDN)
- Plain HTML / CSS / JavaScript modules
- No Node.js, npm, bundler, or backend required
- Progress saved in `localStorage`

## Run locally

Serve the project folder over HTTP (ES modules will not load from `file://`):

```bash
python3 -m http.server 3847 --bind 127.0.0.1
```

Open `http://127.0.0.1:3847` in your browser.

Any static host works the same way (GitHub Pages, Netlify, etc.).

## How to play (Phase 2)

1. Tap the battlefield to attack (not the upgrade bar or nav).
2. Defeat 5 monsters to clear a stage; every 5th stage is a timed boss.
3. Spend gold on **Upgrade** (x1 / x10 / x100 / MAX) to raise tap damage.
4. If a boss timer runs out, you retreat one stage and can **Challenge Boss** again.
5. Progress autosaves every 10 seconds.

## Project layout

See `DEVELOPMENT.md` for phase tracking. Source lives under `js/` (core, scenes, systems, data) with styles in `css/styles.css`.

## Next

Phase 3 adds Realmwalkers (auto-attacking heroes). Wait until Phase 2 feels right before continuing.
