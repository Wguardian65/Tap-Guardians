# Shatterborn — Development Log

## Completed

### Phase 1 — Core Foundation

- Static project structure (HTML/CSS/JS modules, Phaser 3 CDN)
- Boot splash with Shatterborn branding
- Responsive portrait shell with safe-area friendly framing
- Forgotten Forest procedural background and atmosphere particles
- Main character (Shatterborn) with idle bob and swing attack
- Five basic monsters with procedural bodies + tint variants
- Tap/click combat limited to the battlefield (UI chrome does not attack)
- Monster health bar and name
- Floating damage numbers (pooled) + critical styling
- Hit flash, screen shake, slash FX, death tween, gold particles
- Gold rewards on kill
- Automatic monster respawn
- Basic `localStorage` save/autosave (`GameState` + `SaveManager`)
- Bottom nav shows Battle active; Heroes/Relics/Skills/Shop clearly locked for later phases

## Unfinished (by design — later phases)

- Stage advancement / bosses / upgrades (Phase 2)
- Realmwalkers (Phase 3)
- Relics / inventory (Phase 4)
- Skills / Path of Ascension (Phase 5)
- Rebirth (Phase 6)
- Familiars, Bestiary, Weapon Mastery, Achievements (Phase 7+)
- Audio assets
- External artwork (currently procedural)

## Known issues / limitations

- Stage stays at 1 in Phase 1; kills accumulate for HUD feedback only
- No audio (Phaser audio disabled until assets arrive)
- Monster art is procedural placeholders, not final illustration
- Name customization UI not yet exposed (default name `Shatterborn`)
- Fixed during Phase 1 QA: monster taps no longer double-apply damage (single hit zone + tap debounce)

## How to test Phase 1

1. Serve the folder with any static HTTP server.
2. Confirm boot title appears, then battle loads.
3. Tap the combat area repeatedly — damage numbers, shake, and HP drop.
4. Kill a monster — gold toast, particles, next monster spawns.
5. Refresh the page — gold and kill counters should restore from save.
6. Tap locked bottom tabs — toast explains they unlock later (no fake screens).

## Recommended next phase

**Phase 2 — Progression** (only after Phase 1 is confirmed): stage advancement, boss battles, character upgrades, difficulty scaling, upgrade quantity controls.
