# Assets: sources and licences

Every asset in the Phase 1 build is original to this project or openly licensed. Nothing is taken
from Tap Titans or any other commercial game.

| Asset | Location | Source | Licence / status |
| ----- | -------- | ------ | ---------------- |
| Layered realm scenes (10, animated) | `public/assets/backgrounds/scene-<realm>.png` + `.json`, layers and companion perches in `src/rendering/art/backgrounds/scenes.json` | Environment part sheets supplied by the project owner (`art-src/bg-sheets/`), cut into atlases and composed into 720x1280 scenes by `art-src/bgscene.py` (per-realm specs in `art-src/bg_specs/`) | Supplied by the project owner; only art they made or have rights to may be added. The sheets are low resolution (about 650 to 820 px wide), so skies and distant scenery look soft when scaled up. Replacing a sheet with a larger one only needs a spec re-run |
| Flat realm backdrops (10, fallback) | `public/assets/backgrounds/*.jpg` | Generated for this project with an AI image model from original text prompts describing each realm (Nov 2026), 720x1280 JPEG | Project-owned concept art, now only used while a realm's layered scene loads or if it fails to load. **Temporary**: to be reviewed or replaced with commissioned artwork in Phase 2 |
| Guardian | `src/rendering/art/guardianArt.ts` | Drawn in code (Canvas 2D) at load time | Original, project code. **Temporary placeholder art** |
| Painted monsters (60 realm monsters and bosses across all ten zones, plus 7 special encounters: Crystal Mimic, Gilded Mimic, Mimic Chest, Mana Wraith, Rift Walker, Time Phantom, Vault Keeper) | `public/assets/monsters/<id>.png` + `.json`, layouts in `src/rendering/art/monsters/sprites/layouts.json` | Layered part sheets supplied by the project owner (`art-src/sheets/`), cut into atlases by `art-src/slice.py` (per-monster specs in `art-src/specs/`) and posed as animated rigs (`art-src/layout_specs/`) | Supplied by the project owner; only art they made or have rights to may be added. Elder, Realm Guardian and Ascendant variants reuse the same art. The zone 9, zone 10 and special sheets are low resolution and look soft |
| Monsters with no supplied sheet | `src/rendering/art/monsters/` | Drawn in code from archetypes + per-monster features and palettes | Original, project code. **Temporary placeholder art**; a monster whose atlas fails to load falls back to it |
| Effect textures (sparks, slash, coin, ring, fog…) | `src/rendering/art/fxTextures.ts` | Drawn in code | Original, project code |
| Familiars (10) | `src/content/familiars.ts` | Drawn in code with the monster rig (`familiarArtDef`) | Original, project code. **Temporary placeholder art** |
| Companions (12) | `src/content/companions.ts` | Drawn in code with the monster rig (`companionArtDef`) | Original, project code. **Temporary placeholder art** |
| Slash trails (6) | `src/content/cosmetics.ts` | Tinted slash effect with a colour per trail; no separate art | Original, project code. **Temporary placeholder art** |
| Interface icons | `src/ui/icons.ts` | Hand-written inline SVG | Original, project code. **Temporary**, to be replaced by production UI art |
| App icon | `public/icon.svg` | Hand-written SVG | Original, project code |
| Sound effects and music | `src/audio/AudioEngine.ts` | Synthesized at runtime with Web Audio | Original, project code. **Temporary placeholder audio** |
| Cinzel font | `@fontsource/cinzel` | Google Fonts via Fontsource, self-hosted | SIL Open Font License 1.1 |
| Lilita One font | `@fontsource/lilita-one` | Google Fonts via Fontsource, self-hosted | SIL Open Font License 1.1 |

## Source sheets

The supplied part sheets (`art-src/sheets/` for monsters, `art-src/bg-sheets/` for realm scenes, about 40 MB) are
not tracked on the main branch so the app stays small to publish and download. They are kept on the branch
`cursor/art-sources-26d7` and in earlier commits. To rebuild atlases, restore them with
`git checkout cursor/art-sources-26d7 -- art-src/sheets art-src/bg-sheets && git reset -q art-src/sheets art-src/bg-sheets`.

## Replacing placeholders

- Painted monsters: put the part sheet in `art-src/sheets/<id>.png`, map component numbers to part names in
  `art-src/slice.py` (`python3 art-src/slice.py <id>`), pose the parts in `art-src/layout_defs.py`
  (`python3 art-src/layouts.py <id>` writes a preview to `/tmp/layout-previews`). A monster without a layout
  keeps its procedural art.

- Backdrops: replace the JPEG with the same file name (portrait, ground line at about 70% of the
  height, set by `background.groundAt` in `src/content/realms.ts`).
- Characters and monsters: provide a new `RigBlueprint` (textures + part layout) or a new actor with
  the same methods (see `ARCHITECTURE.md`, "Replacing art"). Monster names, stats and palettes live
  in `src/content/monsters.ts` and do not change when art is swapped.
- Audio: `AudioEngine.play(name)` is the only entry point; recorded files can be mapped to the same
  sound names.

Record every new asset here with its creator, source and licence before merging it.
