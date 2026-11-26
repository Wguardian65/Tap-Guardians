# Assets: sources and licences

Every asset in the Phase 1 build is original to this project or openly licensed. Nothing is taken
from Tap Titans or any other commercial game.

| Asset | Location | Source | Licence / status |
| ----- | -------- | ------ | ---------------- |
| Realm backdrops (10) | `public/assets/backgrounds/*.jpg` | Generated for this project with an AI image model from original text prompts describing each realm (Nov 2026), 720x1280 JPEG | Project-owned concept art. **Temporary**: to be reviewed or replaced with commissioned artwork in Phase 2 |
| Guardian | `src/rendering/art/guardianArt.ts` | Drawn in code (Canvas 2D) at load time | Original, project code. **Temporary placeholder art** |
| Hollowwood and Crystal Expanse monsters (12): Corrupted Treant, Hollow Wolf, Thorn Beast, Forest Wraith, Moss Golem, The Hollow King, Crystal Golem, Shardling, Prism Serpent, Geode Beast, Crystal Elemental, The Shard Colossus | `public/assets/monsters/<id>.png` + `.json`, layouts in `src/rendering/art/monsters/sprites/layouts.json` | Layered part sheets supplied by the project owner (`art-src/sheets/`), cut into atlases by `art-src/slice.py` and posed as animated rigs by `art-src/layout_defs.py` | Supplied by the project owner; only art they made or have rights to may be added. Elder and Ascendant variants reuse the same art |
| Other monsters and bosses (48) | `src/rendering/art/monsters/` | Drawn in code from archetypes + per-monster features and palettes | Original, project code. **Temporary placeholder art** |
| Effect textures (sparks, slash, coin, ring, fog…) | `src/rendering/art/fxTextures.ts` | Drawn in code | Original, project code |
| Familiars (10) | `src/content/familiars.ts` | Drawn in code with the monster rig (`familiarArtDef`) | Original, project code. **Temporary placeholder art** |
| Special monsters (6) | `src/content/specials.ts` | Realm monster art recoloured and scaled (`specialArtDef`) | Original, project code. **Temporary placeholder art** |
| Companions (12) | `src/content/companions.ts` | Drawn in code with the monster rig (`companionArtDef`) | Original, project code. **Temporary placeholder art** |
| Slash trails (6) | `src/content/cosmetics.ts` | Tinted slash effect with a colour per trail; no separate art | Original, project code. **Temporary placeholder art** |
| Interface icons | `src/ui/icons.ts` | Hand-written inline SVG | Original, project code. **Temporary**, to be replaced by production UI art |
| App icon | `public/icon.svg` | Hand-written SVG | Original, project code |
| Sound effects and music | `src/audio/AudioEngine.ts` | Synthesized at runtime with Web Audio | Original, project code. **Temporary placeholder audio** |
| Cinzel font | `@fontsource/cinzel` | Google Fonts via Fontsource, self-hosted | SIL Open Font License 1.1 |
| Lilita One font | `@fontsource/lilita-one` | Google Fonts via Fontsource, self-hosted | SIL Open Font License 1.1 |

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
