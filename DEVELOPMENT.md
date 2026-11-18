# Shatterborn — Development Log

Version **1.0.0** — Phases 1–11 foundation complete as a single static Phaser 3 game.

## Completed by phase

### Phase 1 — Core Foundation
Tap combat, Forgotten Forest battlefield, procedural art, gold, autosave.

### Phase 2 — Progression
Stages, bosses (timer / fail / retry), character upgrades + quantity controls.

### Phase 3 — Realmwalkers
Eight heroes with unlock costs, DPS intervals, milestones, Heroes tab, auto-attacks in battle.

### Phase 4 — Equipment
Relic drops (boss/normal), rarities, eight slots, equip/salvage, weapon mastery XP on tap.

### Phase 5 — Skills
Six active abilities (stage-gated, cooldowns, buffs/DoT/burst) + Path of Ascension skill tree.

### Phase 6 — Rebirth
Unlocks at highest stage 100; Soul Shards; resets gold/stage/temp levels; keeps gear/skills/unlocks.

### Phase 7 — Collections
Familiars (stage unlock + active slot), Bestiary kill tracking (+1 tap at 100 kills/type), achievements + aether rewards, weapon mastery store.

### Phase 8 — Advanced
Ten regions (endless after 500), Corruption levels, six Realm Rifts with modifiers.

### Phase 9 — Saving / Offline / Daily
Autosave + backup, offline gold from hero DPS (8h cap), Daily Offerings, export/reset in More tab, save migration v2.

### Phase 10 — Visual polish
Boss flashes, ability bar, hero/familiar dots, region particle tints, reduced-motion setting hook.

### Phase 11 — Optimization
Object-pooled damage numbers, particle reuse on kill, FPS target config, tab overlay instead of extra scenes, modular systems bundle.

## Known limitations

- Procedural placeholder art (no external sprites/audio yet)
- Relic/skill UI is list-based (functional, not final boutique UX)
- Rifts apply combat modifiers but are not separate dungeon maps
- Crafting / Orders / multiplayer called out as future — not implemented
- Name customization still defaults to “Shatterborn”

## Test checklist

1. Fresh load → recruit Aldric → see auto DPS
2. Reach stage 5 boss → kill or fail + Challenge Boss
3. Get a relic drop → equip in Relics tab
4. Spend skill points after stage 10+
5. Leave tab open 20s+, reload → offline gold popup (if heroes unlocked)
6. Claim Daily Offering once per calendar day
7. At stage 100+, Rebirth → shards + reset stage

## Next ideas (post-1.0)

- Real artwork / SFX
- Deeper rift dungeon scenes
- Crafting materials pipeline
- Cloud save / accounts
