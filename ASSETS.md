# Assets: sources and licences

Every asset in the Phase 1 build is original to this project or openly licensed. Nothing is taken
from Tap Titans or any other commercial game.

| Asset | Location | Source | Licence / status |
| ----- | -------- | ------ | ---------------- |
| Layered realm scenes (10, animated) | `public/assets/backgrounds/scene-<realm>.png` + `.json`, layers and companion perches in `src/rendering/art/backgrounds/scenes.json` | Environment part sheets supplied by the project owner (`art-src/bg-sheets/`), cut into atlases and composed into 720x1280 scenes by `art-src/bgscene.py` (per-realm specs in `art-src/bg_specs/`) | Supplied by the project owner; only art they made or have rights to may be added. The sheets are low resolution (about 650 to 820 px wide), so skies and distant scenery look soft when scaled up. Replacing a sheet with a larger one only needs a spec re-run |
| Flat realm backdrops (10, fallback) | `public/assets/backgrounds/*.jpg` | Generated for this project with an AI image model from original text prompts describing each realm (Nov 2026), 720x1280 JPEG | Project-owned concept art, now only used while a realm's layered scene loads or if it fails to load. **Temporary**: to be reviewed or replaced with commissioned artwork in Phase 2 |
| Painted Guardian (player character, sword tiers and HUD portrait) | `public/assets/companions/guardian.png` + `.json`, `public/assets/guardian-portrait.png`, rig in `src/rendering/art/companions/layouts.json` | Modular part sheet supplied by the project owner (`art-src/companion-sheets/guardian.png`), cut and posed by `art-src/companions.py` with `art-src/companion_specs/guardian.py`. The four weapon tiers are colour variants of the one painted sword | Supplied by the project owner; only art they made or have rights to may be added. The procedural Guardian in `src/rendering/art/guardianArt.ts` remains as a fallback if the atlas fails to load |
| Playable heroes (Crimson Reaver, Voidcaller, Verdant Shade, Nightbow Ranger, Frostward) | `public/assets/companions/<id>.png` + `.json` (animated rigs), `public/assets/characters/<id>-card.png` and `<id>-portrait.png` (selection screen and HUD), rigs in `src/rendering/art/companions/layouts.json` | Character sheets supplied by the project owner (`art-src/companion-sheets/<id>.png`), cut and posed by `art-src/companions.py` with the specs in `art-src/companion_specs/`. Attack animations are keyframed in `src/rendering/actors/attackStyles.ts` | Supplied by the project owner; only art they made or have rights to may be added |
| Painted monsters (60 realm monsters and bosses across all ten zones, plus 7 special encounters: Crystal Mimic, Gilded Mimic, Mimic Chest, Mana Wraith, Rift Walker, Time Phantom, Vault Keeper) | `public/assets/monsters/<id>.png` + `.json`, layouts in `src/rendering/art/monsters/sprites/layouts.json` | Layered part sheets supplied by the project owner (`art-src/sheets/`), cut into atlases by `art-src/slice.py` (per-monster specs in `art-src/specs/`) and posed as animated rigs (`art-src/layout_specs/`) | Supplied by the project owner; only art they made or have rights to may be added. Elder, Realm Guardian and Ascendant variants reuse the same art. The zone 9 and zone 10 sheets are low resolution and look soft; the special monsters (except Mimic Chest) use newer high-resolution sheets |
| Monsters with no supplied sheet | `src/rendering/art/monsters/` | Drawn in code from archetypes + per-monster features and palettes | Original, project code. **Temporary placeholder art**; a monster whose atlas fails to load falls back to it |
| Effect textures (sparks, slash, coin, ring, fog…) | `src/rendering/art/fxTextures.ts` | Drawn in code | Original, project code |
| Painted familiars (12: Kael, Lyra, Thorne, Seraphina, Vex, Darius, Brannoc, Sylvara, Nerith, Ysolde, Orin, Morrigan) | `public/assets/familiars/<id>.png` + `.json` (animated rigs) and `<id>-card.jpg` (Familiars tab portraits), rigs in `src/rendering/art/familiars/layouts.json` | Modular-parts sheets supplied by the project owner (`art-src/familiar-sheets/`, the `Tap_Guardians_Familiars` set), cut into atlases by `art-src/familiars.py` and posed as animated rigs (specs in `art-src/familiar_specs/`, shared humanoid rig in `_humanoid.py`); portraits cropped by `art-src/familiar_portraits.py` | Supplied by the project owner; only art they made or have rights to may be added. The sheets are small, so the parts are pre-upscaled 2x and look soft on screen |
| Familiar fallback | `src/content/familiars.ts` | Drawn in code with the monster rig (`familiarArtDef`, using each character's companion fallback look) | Original, project code. **Temporary placeholder art**, used only if a familiar atlas fails to load |
| Painted companions (12: Kael, Lyra, Thorne, Seraphina, Vex, Darius, Brannoc, Sylvara, Nerith, Ysolde, Orin, Morrigan) | `public/assets/companions/<id>.png` + `.json`, rigs in `src/rendering/art/companions/layouts.json` | Modular-parts character sheets (`Tap_Guardians_Characters_batch_01/02`, 1055 px wide) supplied by the project owner (`art-src/companion-sheets/<id>.png`), cut into half-size atlases by `art-src/companions.py` and posed as animated rigs (per-companion specs in `art-src/companion_specs/`, boxes read off each sheet in `_humanoid.py` coordinates) | Supplied by the project owner; only art they made or have rights to may be added. Companions are drawn small on the battlefield, so fine detail only shows in the gallery view. Legs are cut as one piece per leg, so the walk is a gentle sway rather than a stride |
| Companion fallback | `src/rendering/art/heroArt.ts`, `src/content/companions.ts` | Drawn in code with the monster rig (`heroBlueprint`, `companionArtDef`) | Original, project code. **Temporary placeholder art**, used only if a companion atlas fails to load |
| Slash trails (6) | `src/content/cosmetics.ts` | Tinted slash effect with a colour per trail; no separate art | Original, project code. **Temporary placeholder art** |
| Interface icons | `src/ui/icons.ts` | Hand-written inline SVG | Original, project code. **Temporary**, to be replaced by production UI art |
| App icons | `public/favicon-v2.png`, `apple-touch-icon-v2.png`, `icon-192-v2.png`, `icon-512-v2.png` | Supplied by the project owner (Tap Guardians logo) | Project-owned |
| Sound effects, tap sounds, music styles and the 16 songs (`src/audio/songs.ts`) | `src/audio/AudioEngine.ts`, `src/audio/musicStyles.ts`, `src/audio/tapSounds.ts` | Synthesized at runtime with Web Audio; no recordings or samples (except the row below) | Original, project code. No third-party audio, so no copyright or attribution obligations. **Temporary placeholder audio** |
| Recorded music, 8 tracks (Magician Village, Peaceful Ville, Village of Snow, Hot Springs Town, Heavy Dungeon, Hope, Heartfelt Battle, The Final Battle) | `public/assets/music/<id>.ogg`, credits in `public/assets/music/CREDITS.txt`, data in `src/audio/recordings.ts` | Found on OpenGameArt.org and downloaded from each track's page, then re-encoded to Ogg Vorbis and levelled to -23 LUFS. Authors: beardalaxy, Bobjt, zesona (Chris Murphy), Kistol, MintoDog (2), request, skrjablin | CC0 1.0 public domain dedication by each author, as stated on its OpenGameArt page. No attribution required, credited anyway. Only played by the Real recordings music style and fetched on demand |
| Cinzel font | `@fontsource/cinzel` | Google Fonts via Fontsource, self-hosted | SIL Open Font License 1.1 |
| Lilita One font | `@fontsource/lilita-one` | Google Fonts via Fontsource, self-hosted | SIL Open Font License 1.1 |

## Source sheets

The supplied part sheets (`art-src/sheets/` for monsters, `art-src/bg-sheets/` for realm scenes, `art-src/companion-sheets/` for companions) are
not tracked on the main branch so the app stays small to publish and download. They are kept on the branch
`cursor/art-sources-26d7` and in earlier commits. To rebuild atlases, restore them with
`git checkout cursor/art-sources-26d7 -- art-src/sheets art-src/bg-sheets art-src/companion-sheets && git reset -q art-src/sheets art-src/bg-sheets art-src/companion-sheets`.

## Replacing placeholders

- Painted monsters: put the part sheet in `art-src/sheets/<id>.png`, map component numbers to part names in
  `art-src/slice.py` (`python3 art-src/slice.py <id>`), pose the parts in `art-src/layout_defs.py`
  (`python3 art-src/layouts.py <id>` writes a preview to `/tmp/layout-previews`). A monster without a layout
  keeps its procedural art.

- Painted companions: put the part sheet in `art-src/companion-sheets/<id>.png`, write `art-src/companion_specs/<name>.py`
  (crop boxes per part, then the rest-pose rig; see the docstring in `art-src/companions.py` and `kael_bladeborn.py`
  as the reference) and run `python3 art-src/companions.py <id>`; previews go to `/tmp/companion-previews`.
  `--parts <id>` shows the cut parts and `--grid <id> x0 y0 x1 y1` a zoomed grid for finding boxes. A part named
  `weapon` is swung by the game on every attack through its parent arm.
- Painted familiars: same flow with `art-src/familiar-sheets/<id>.png`, `art-src/familiar_specs/<name>.py` and
  `python3 art-src/familiars.py <id>`. A spec may set `PART_SCALE = 2` to upscale small parts when cutting (the default
  0.5 halves large parts), and a part option `main=0.3` drops label text and stray bits. `?gallery=familiars` (and
  `?gallery=companions`) in the dev server show the rigs.
- The Guardian sheet is low resolution (the head is about 64 px wide), so close up it is soft.
- Backdrops: replace the JPEG with the same file name (portrait, ground line at about 70% of the
  height, set by `background.groundAt` in `src/content/realms.ts`).
- Characters and monsters: provide a new `RigBlueprint` (textures + part layout) or a new actor with
  the same methods (see `ARCHITECTURE.md`, "Replacing art"). Monster names, stats and palettes live
  in `src/content/monsters.ts` and do not change when art is swapped.
- Audio: `AudioEngine.play(name)` is the only entry point; recorded files can be mapped to the same
  sound names.

Record every new asset here with its creator, source and licence before merging it.
