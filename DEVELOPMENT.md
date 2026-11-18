# Shatterborn — Development Log

## Completed

### Phase 1 — Core Foundation

- Static project structure (HTML/CSS/JS modules, Phaser 3 CDN)
- Boot splash, portrait shell, Forgotten Forest battlefield
- Tap combat, HP bars, damage numbers, gold, autosave
- Procedural character/monsters; locked later-phase nav tabs

### Phase 2 — Progression

- Stage advancement after 5 normal kills
- Boss every 5th stage (10× HP, 6× gold, 30s timer, entrance flash)
- Boss fail retreats to previous stage; **Challenge Boss** retry (keeps gold)
- Character upgrades (tap damage) with x1 / x10 / x100 / MAX
- Upgrade panel above bottom nav (outside combat hit zone)
- Gold economy + exponential cost/damage growth in `config.js`
- HUD: stage progress, best stage, tap damage, boss timer

## Unfinished (later phases)

- Realmwalkers (Phase 3)
- Relics / inventory (Phase 4)
- Skills / Path of Ascension (Phase 5)
- Rebirth (Phase 6)
- Familiars, Bestiary, Weapon Mastery, Achievements (Phase 7+)
- Audio / final artwork

## Known issues / limitations

- Only Forgotten Forest region content so far (stages scale endlessly with same roster)
- Region boss name (Hollow King) reserved for stage 50 multiples
- Name customization UI not exposed yet
- Procedural placeholder art

## How to test Phase 2

1. Serve folder: `python3 -m http.server 3847 --bind 127.0.0.1`
2. Clear old save if needed (DevTools → Application → Local Storage) or play fresh.
3. Kill 5 monsters → stage advances; toast confirms.
4. Reach stage 5 → boss appears with timer; defeat or let timer expire.
5. On fail → retreated stage + Challenge Boss button; gold unchanged.
6. Buy upgrades with x1/x10; confirm tap damage rises and costs scale.
7. Refresh → stage, gold, level, damage restore.

## Recommended next phase

**Phase 3 — Realmwalkers** (after Phase 2 is confirmed): hero recruitment, auto-attacks, upgrades, hero UI.
