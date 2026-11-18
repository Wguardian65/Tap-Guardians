# Shatterborn

**The realm may be broken. Your power is not.**

Shatterborn is a portrait idle action RPG for mobile and desktop web. Phase 1 delivers the combat foundation: tap the battlefield, defeat corrupted monsters in the Forgotten Forest, earn gold, and watch procedural dark-fantasy combat effects.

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

## How to play (Phase 1)

1. Tap or click anywhere on the battlefield (not the top/bottom chrome).
2. Damage numbers and hit effects appear on the monster.
3. When a monster dies, you gain gold and the next creature spawns.
4. Progress autosaves every 10 seconds.

## Project layout

See `DEVELOPMENT.md` for phase tracking. Source lives under `js/` (core, scenes, systems, data) with styles in `css/styles.css`.

## Next

Phase 2 adds stage advancement, bosses, character upgrades, and the gold economy. Do not start it until Phase 1 is confirmed working.
