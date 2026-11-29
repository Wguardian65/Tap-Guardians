# Assets: sources and licences

Every asset in the Phase 1 build is original to this project or openly licensed. Nothing is taken
from Tap Titans or any other commercial game.

| Asset | Location | Source | Licence / status |
| ----- | -------- | ------ | ---------------- |
| Painted realm backdrops (10) | `public/assets/backgrounds/<realm>.jpg` (1080x1920) | Generated for this project with an AI image model from original text prompts, one per realm, in a shared style (painted fantasy concept art, open arena floor at about 70 percent of the height, no characters or text), Nov 2026. The 720x1280 originals were upscaled 1.5x with Lanczos resampling, lightly sharpened and given fine grain, then saved as progressive JPEG | Project-owned concept art. **Temporary**: to be reviewed or replaced with commissioned artwork in Phase 2. Replace a file with the same name to swap a realm (portrait, ground line at about 70 percent of the height, set by `background.groundAt` in `src/content/realms.ts`) |
| Layered realm scenes (10, animated, currently off) | `public/assets/backgrounds/scene-<realm>.png` + `.json`, layers and companion perches in `src/rendering/art/backgrounds/scenes.json` | Environment part sheets supplied by the project owner (`art-src/bg-sheets/`), cut into atlases and composed into 720x1280 scenes by `art-src/bgscene.py` (per-realm specs in `art-src/bg_specs/`) | Supplied by the project owner; only art they made or have rights to may be added. Switched off by `LAYERED_SCENES` because the sheets are low resolution (about 650 to 820 px wide), so skies and scenery looked soft and blocky on phones. Replacing a sheet with a larger one only needs a spec re-run |
| Painted Guardian (player character, sword tiers and HUD portrait) | `public/assets/companions/guardian.png` + `.json`, `public/assets/guardian-portrait.png`, rig in `src/rendering/art/companions/layouts.json` | Modular part sheet supplied by the project owner (`art-src/companion-sheets/guardian.png`), cut and posed by `art-src/companions.py` with `art-src/companion_specs/guardian.py`. The four weapon tiers are colour variants of the one painted sword | Supplied by the project owner; only art they made or have rights to may be added. The procedural Guardian in `src/rendering/art/guardianArt.ts` remains as a fallback if the atlas fails to load |
| Playable heroes (Crimson Reaver, Voidcaller, Verdant Shade, Nightbow Ranger, Frostward) | `public/assets/companions/<id>.png` + `.json` (animated rigs), `public/assets/characters/<id>-card.png` and `<id>-portrait.png` (selection screen and HUD), rigs in `src/rendering/art/companions/layouts.json` | Character sheets supplied by the project owner (`art-src/companion-sheets/<id>.png`), cut and posed by `art-src/companions.py` with the specs in `art-src/companion_specs/`. Attack animations are keyframed in `src/rendering/actors/attackStyles.ts` | Supplied by the project owner; only art they made or have rights to may be added |
| High-resolution painted monsters (all 60 realm monsters and bosses, the 7 special encounters and Nhal'Zeroth) | `public/assets/monsters/hd/<id>.webp` + `.json`, layouts in `src/rendering/art/monsters/sprites/layouts.hd.json` | AI-generated paintings (one per monster, on a flat key colour), keyed to transparency and cropped by `art-src/hd_monsters/` (`manifest.py` holds the prompts, `chroma_key.py`, `build.py`). Each monster is one animated rig: a breathing/sway idle per archetype plus an additive glow layer on luminous creatures | Generated for this project; no third-party or Tap Titans material. The legacy part-sheet monsters below stay in the project behind the `HD_MONSTERS` switch in `src/rendering/art/monsters/sprites/index.ts` |
| Painted monsters (60 realm monsters and bosses across all ten zones, plus 7 special encounters: Crystal Mimic, Gilded Mimic, Mimic Chest, Mana Wraith, Rift Walker, Time Phantom, Vault Keeper) | `public/assets/monsters/<id>.png` + `.json`, layouts in `src/rendering/art/monsters/sprites/layouts.json` | Layered part sheets supplied by the project owner (`art-src/sheets/`), cut into atlases by `art-src/slice.py` (per-monster specs in `art-src/specs/`) and posed as animated rigs (`art-src/layout_specs/`) | Supplied by the project owner; only art they made or have rights to may be added. Elder, Realm Guardian and Ascendant variants reuse the same art. The zone 9 and zone 10 sheets are low resolution and look soft; the special monsters (except Mimic Chest) use newer high-resolution sheets |
| Nhal'Zeroth (Hard Tower finale, working name) | `src/content/monsters.ts` | Drawn in code from the `boss` archetype, palette and features (wings, crown). Its barriers, shadows and seals are drawn in `src/scenes/BattleScene.ts`. Its Guardian aura, portrait border and slash skin are drawn in code too. **Temporary placeholder art**; to be replaced when the supplied sheet arrives | Original, project code |
| Exclusive cosmetics (3) | `src/content/cosmetics.ts`, `src/ui/styles.css` | The Eternity Aura and Oblivion's Edge are drawn in `BattleScene.ts` and the Eternity Border is a CSS gradient on the portrait frame. No separate art | Original, project code. **Temporary placeholder art** |
| Vaelkrath, The Thronebreaker (Normal Tower finale) | `public/assets/monsters/vaelkrath.png` + `.json`, layout in `src/rendering/art/monsters/sprites/layouts.json` | Single boss illustration supplied by the project owner, cut from the sheet to a transparent single-frame atlas (one `body` part, animated as a rig). Its orbiting crystals, boss glow and unstable shakes are drawn in code in `src/scenes/BattleScene.ts` | Supplied by the project owner; only art they made or have rights to may be added |
| Monsters with no supplied sheet | `src/rendering/art/monsters/` | Drawn in code from archetypes + per-monster features and palettes | Original, project code. **Temporary placeholder art**; a monster whose atlas fails to load falls back to it |
| Effect textures (sparks, slash, coin, ring, fog…) | `src/rendering/art/fxTextures.ts` | Drawn in code | Original, project code |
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
- The Guardian sheet is low resolution (the head is about 64 px wide), so close up it is soft.
- Backdrops: replace the JPEG with the same file name (portrait, ground line at about 70% of the
  height, set by `background.groundAt` in `src/content/realms.ts`).
- Characters and monsters: provide a new `RigBlueprint` (textures + part layout) or a new actor with
  the same methods (see `ARCHITECTURE.md`, "Replacing art"). Monster names, stats and palettes live
  in `src/content/monsters.ts` and do not change when art is swapped.
- Audio: `AudioEngine.play(name)` is the only entry point; recorded files can be mapped to the same
  sound names.

Record every new asset here with its creator, source and licence before merging it.
