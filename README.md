# Shatterborn

**The realm may be broken. Your power is not.**

A portrait idle action RPG for mobile and desktop web. Tap to fight, recruit Realmwalkers, equip Relics, spend Soul Shards on the Path of Ascension, and Rebirth at stage 100.

## Stack

- Phaser 3 (CDN)
- Plain HTML / CSS / ES modules
- No Node.js, npm, bundler, or backend
- Progress in `localStorage` (export via More → console)

## Run locally

```bash
python3 -m http.server 3847 --bind 127.0.0.1
```

Open `http://127.0.0.1:3847`

## Themes

Every **100 stages** the realm shifts to a new visual theme (background, accent colors, particles, HP bar):

| Stages | Theme |
|--------|--------|
| 1–100 | Void Crystals |
| 101–200 | Frozen Wastes |
| 201–300 | Burning Abyss |
| 301–400 | Cursed Kingdom |
| 401–500 | Toxic Marsh |
| 501–600 | Shadow Realm |
| 601–700 | Fallen Heavens |
| 701–800 | Shattered Throne |

After 800, themes cycle again (Cycle 2, Cycle 3, …).

## How to play

1. **Battle** — tap to swing your weapon; recruited Realmwalkers stand on the field and idle-attack.
2. Clear 5 monsters per stage; **boss every 5th stage** (30s timer).
3. **Upgrade** tap damage (x1/x10/x100/MAX) on the battle bar.
4. **Heroes** — recruit Aldric (100g) and more; upgrade their levels.
5. **Relics** — boss drops; equip / salvage in the Relics tab.
6. **Skills** — Path of Ascension (points from stages/10 + Soul Shards) and battle abilities.
7. **More** — Rebirth, Daily Offering, Corruption, Realm Rifts, Familiars, sound, rename, settings.

Tap once to unlock sound. Mute anytime under **More**.

## Project layout

See `DEVELOPMENT.md` for phase history. Code lives under `js/` (core, data, scenes, systems).
