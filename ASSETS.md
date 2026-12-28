# Assets: sources and licences

Every asset in the Phase 1 build is original to this project or openly licensed. Nothing is taken
from Tap Titans or any other commercial game.

| Asset | Location | Source | Licence / status |
| ----- | -------- | ------ | ---------------- |
| Painted realm backdrops (14) | `public/assets/backgrounds/<realm>.jpg` (1080x1920) | First ten generated Nov 2026 with an AI image model from original text prompts, in a shared style (painted fantasy concept art, open arena floor at about 70 percent of the height, no characters or text); upscaled 1.5x with Lanczos, lightly sharpened and given fine grain, progressive JPEG. Four late-game realms (Clockwork Depths, Bloodmoon Reach, Dreaming Garden, Obsidian Throne) are Cursor generation Dec 2026, same composition and licence | Project-owned concept art. **Temporary**: to be reviewed or replaced with commissioned artwork in Phase 2. Replace a file with the same name to swap a realm (portrait, ground line at about 70 percent of the height, set by `background.groundAt` in `src/content/realms.ts`). Generated for this project; no third-party or Tap Titans material |
| Layered realm scenes (10, animated, currently off) | `public/assets/backgrounds/scene-<realm>.png` + `.json`, layers and companion perches in `src/rendering/art/backgrounds/scenes.json` | Environment part sheets supplied by the project owner (`art-src/bg-sheets/`), cut into atlases and composed into 720x1280 scenes by `art-src/bgscene.py` (per-realm specs in `art-src/bg_specs/`) | Supplied by the project owner; only art they made or have rights to may be added. Switched off by `LAYERED_SCENES` because the sheets are low resolution (about 650 to 820 px wide), so skies and scenery looked soft and blocky on phones. Replacing a sheet with a larger one only needs a spec re-run |
| Painted Guardian (player character, sword tiers and HUD portrait) | `public/assets/companions/guardian.png` + `.json`, `public/assets/guardian-portrait.png`, rig in `src/rendering/art/companions/layouts.json` | Modular part sheet supplied by the project owner (`art-src/companion-sheets/guardian.png`), cut and posed by `art-src/companions.py` with `art-src/companion_specs/guardian.py`. The four weapon tiers are colour variants of the one painted sword | Supplied by the project owner; only art they made or have rights to may be added. The procedural Guardian in `src/rendering/art/guardianArt.ts` remains as a fallback if the atlas fails to load |
| Playable heroes (Crimson Reaver, Voidcaller, Verdant Shade, Nightbow Ranger, Frostward) | `public/assets/companions/<id>.png` + `.json` (animated rigs), `public/assets/characters/<id>-card.png` and `<id>-portrait.png` (selection screen and HUD), rigs in `src/rendering/art/companions/layouts.json` | Character sheets supplied by the project owner (`art-src/companion-sheets/<id>.png`), cut and posed by `art-src/companions.py` with the specs in `art-src/companion_specs/`. Attack animations are keyframed in `src/rendering/actors/attackStyles.ts` | Supplied by the project owner; only art they made or have rights to may be added |
| High-resolution painted monsters (all 84 realm monsters and bosses across 14 realms, the 7 special encounters, Nhal'Zeroth, Vaelkrath, the 4 Guild Raid bosses, and the 4 World Bosses `wb-worldeater`, `wb-archon`, `wb-obsidian`, `wb-nightmare`) | `public/assets/monsters/hd/<id>.webp` + `.json`, layouts in `src/rendering/art/monsters/sprites/layouts.hd.json` | AI-generated paintings (one per monster, on a flat key colour), keyed to transparency and cropped by `art-src/hd_monsters/` (`manifest.py` holds the prompts, `chroma_key.py`, `build.py`). Attack contact sheets pack via `art-src/hd_attack_sheets/pack.py`. Each monster is one animated rig: a breathing/sway idle per archetype plus an additive glow layer on luminous creatures. Raid bosses, the 24 late-game realm monsters (Clockwork Depths, Bloodmoon Reach, Dreaming Garden, Obsidian Throne), and the 4 World Bosses are Cursor generation Dec 2026 in the same Krampus pipeline; sources under `art-src/hd_monsters/raid-src/`, `late-src/`, and `world-src/` (gitignored) | Generated for this project; no third-party or Tap Titans material. The legacy part-sheet monsters below stay in the project behind the `HD_MONSTERS` switch in `src/rendering/art/monsters/sprites/index.ts` |
| Painted monsters (60 realm monsters and bosses across all ten zones, plus 7 special encounters: Crystal Mimic, Gilded Mimic, Mimic Chest, Mana Wraith, Rift Walker, Time Phantom, Vault Keeper) | `public/assets/monsters/<id>.png` + `.json`, layouts in `src/rendering/art/monsters/sprites/layouts.json` | Layered part sheets supplied by the project owner (`art-src/sheets/`), cut into atlases by `art-src/slice.py` (per-monster specs in `art-src/specs/`) and posed as animated rigs (`art-src/layout_specs/`) | Supplied by the project owner; only art they made or have rights to may be added. Elder, Realm Guardian and Ascendant variants reuse the same art. The zone 9 and zone 10 sheets are low resolution and look soft; the special monsters (except Mimic Chest) use newer high-resolution sheets |
| Nhal'Zeroth (Hard Tower finale, working name) | `src/content/monsters.ts` | Drawn in code from the `boss` archetype, palette and features (wings, crown). Its barriers, shadows and seals are drawn in `src/scenes/BattleScene.ts`. Its Guardian aura, portrait border and slash skin are drawn in code too. **Temporary placeholder art**; to be replaced when the supplied sheet arrives | Original, project code |
| Exclusive cosmetics (9) | `public/assets/fx/cosmetics/` (`eternity-aura`, `oblivions-edge`, `frostfall-aura`, `warlord-aura`, `colosseum-aura`, `champions-edge`), `public/assets/ui/cosmetics/` (`eternity-border`, `frostfall-border`, `pantheon-border`), fallbacks in `BattleScene.ts` / CSS | Cursor image generation, Dec 2026, keyed by `scripts/paint_fx_to_webp.py` / `paint_to_webp.py`. Painted overrides when listed in manifests; Graphics / CSS gradients remain as fallbacks. Warlord Aura is the Raid Shop exclusive (orange-red war-fire ring with a clear centre hole, loaded as `fx-cos-warlord-aura`). Pantheon Border is the all-Guardians exclusive (radiant gold filigree with rainbow shimmer and a ring of crests/gems). Arena shop exclusives: Colosseum Aura and Champion's Edge (Cursor image generation, Dec 2026, keyed by scripts/paint_fx_to_webp.py; loaded as fx-cos-colosseum-aura / fx-cos-champions-edge; the drawn ring and tinted slash remain as fallbacks) | Generated for this project; no third-party or Tap Titans material |
| Vaelkrath, The Thronebreaker (Normal Tower finale) | HD: `public/assets/monsters/hd/vaelkrath.webp` + `.json` (body + attack frames); legacy: `public/assets/monsters/vaelkrath.png` + `.json` | HD idle and 2×2 attack sheet generated for this project from the owner-supplied design, packed by `art-src/hd_attack_sheets/pack.py`. Legacy single-frame atlas remains as the non-HD fallback. Orbiting crystals, boss glow and unstable shakes are drawn in `src/scenes/BattleScene.ts` | HD art generated for this project; legacy sheet supplied by the project owner |
| Monsters with no supplied sheet | `src/rendering/art/monsters/` | Drawn in code from archetypes + per-monster features and palettes | Original, project code. **Temporary placeholder art**; a monster whose atlas fails to load falls back to it |
| Effect textures (sparks, slash, coin, ring, fog…) | Painted: `public/assets/fx/*.webp` + `manifest.json`; procedural fallback: `src/rendering/art/fxTextures.ts` | Combat FX (`fx-slash`, `fx-spark`, `fx-ring`, `fx-coin`, `fx-star`, `fx-shard`, `fx-ember`, `fx-snow`, `fx-bubble`, `fx-crack`) are Cursor-generated on black then luminance-to-alpha via `scripts/paint_fx_to_webp.py`. Soft, shadow, beam, fog and vignette stay procedural | Generated for this project; no third-party or Tap Titans material |
| High-resolution painted companions (the same 12: Kael, Lyra, Thorne, Seraphina, Vex, Darius, Brannoc, Sylvara, Nerith, Ysolde, Orin, Morrigan) and their card portraits | `public/assets/companions/hd/<id>.webp` + `.json`, layouts in `src/rendering/art/companions/layouts.hd.json`, cards `public/assets/companions/<id>-card.jpg` (288 px) | AI-generated repaintings of the supplied designs: each old figure was passed as a reference image so the character keeps its face, outfit and colours, then keyed to transparency and cropped by `art-src/hd_companions/` (`build.py`). Each companion is one animated rig (breathing and sway idle) with a faint additive glow on casters. The old part-sheet atlases below stay behind the `HD_COMPANIONS` switch in `src/rendering/art/companions/sprites.ts` | Generated for this project from the owner-supplied character designs; no third-party or Tap Titans material |
| High-resolution painted Guardians (Crimson Reaver, Voidcaller, Verdant Shade, Nightbow Ranger, Frostward), their battle paintings, cards and portraits | `public/assets/companions/hd/<id>.webp` + `.json` (battle painting), `public/assets/characters/hd/<id>-card.webp` (480 px) and `-portrait.webp` (256 px), layouts and weapon/glow anchors in `src/rendering/art/companions/layouts.hd.json` | AI-generated repaintings of the supplied hero designs: each old card was passed as a reference image so the hero keeps its face, outfit, weapon and colours, then keyed to transparency and cropped by `art-src/hd_guardians/build.py`. Weapon-tip, muzzle and glow anchors for all 17 painted figures are written by `art-src/hd_anchors/apply.py` | Generated for this project from the owner-supplied character designs; no third-party or Tap Titans material. The earlier pixel-art cards and part rigs stay behind the `HD_CHARACTER_ART` switch in `src/content/characters.ts` |
| Painted gear inventory art, all 127 pieces | `public/assets/guardian/hd/gear/<baseId>.png`; cleaned sources `art-src/gear_art/clean/` | Equipment sheets generated by the project owner with ChatGPT (`Tap_Guardians_All_127_Equipment` package), backgrounds removed and fitted to the slot canvases by `art-src/gear_art/clean_items.py`, copied in by `promote_items.py`. Eternal, Absolute and Solar Wake come from the owner's corrected remaining-art patch (already transparent; tidied and fitted by `clean_items.py --patch`). Twilight Mantle is a separate owner image (`art-src/gear_art/incoming/aura-twilight-mantle.png`) | Generated for this project; no third-party or Tap Titans material |
| Painted worn armor (Guardian wearing each armor, standing + 4 attack poses) | `public/assets/guardian/hd/guardian-<armorBaseId>.webp` + `.json`, registry `src/rendering/art/guardianArmorBodies.ts`, originals `art-src/gear_art/originals/` | Generated by the project owner with ChatGPT from the prompts in `art-src/gear_art/` and the Guardian reference images, keyed and packed by `art-src/gear_art/build_armor.py` | Generated for this project; no third-party or Tap Titans material |
| Painted interface art (tab, menu, currency and ability icons; stage medallion; health bar frame; panel trim ornament) | `public/assets/ui/*.webp`, sources `art-src/ui/incoming/` | Generated by the project owner with ChatGPT through Cursor on a green screen, keyed and cut by `art-src/ui/build_ui.py` | Generated for this project; no third-party or Tap Titans material |
| Painted Guardian Path skill node icons | `public/assets/ui/skills/nodes/<path>-<index>.webp`, manifest `public/assets/ui/skills/nodes/manifest.json`, sources `art-src/skills/nodes/node-<path>-<index>.png` | Generated for this project with Cursor image generation (glossy high-fantasy mobile UI, cyan Arcanist palette where applicable), keyed and sized by `scripts/paint_to_webp.py` | Generated for this project; no third-party or Tap Titans material |
| Painted Rift fusion icons (15) | `public/assets/ui/rift/fusions/<id>.webp`, manifest `public/assets/ui/rift/fusions/manifest.json`, sources `art-src/rift/fusions/<id>-src.jpg` | Cursor image generation (glossy painted mobile UI, gold rim, matched to `chests/golden.webp`, `skill-point.webp`, `rift/orb.webp`), keyed and sized by `scripts/paint_to_webp.py` | Generated for this project; no third-party or Tap Titans material |
| Playable Guardian paintings (Ironheart Vanguard, Stormcaller, Grave Reaper, Voidbound, Solar Seraph, Duskwind Ranger, Ironfist Monk, Ashfang Rogue, Tidecaller Lancer, Aurora Priestess, Bloodmoon Berserker, and the 28 Guardians from every mode added in "Guardians from every mode" (Skyreach Huntress through Dawnfire Archangel); standing + 4 attack poses) | `public/assets/guardian/hd/guardian-<id>.webp` + `.json`, registry `src/rendering/art/guardianSkinBodies.ts`, sheets `art-src/guardians/incoming/`, originals `art-src/guardians/originals/` | Generated by the project owner with ChatGPT through Cursor, on a green screen, keyed, split and packed by `art-src/guardians/build_guardian.py` | Generated for this project; no third-party or Tap Titans material |
| Vault wave 2 Guardians (25: Eclipse Seraph through Runestone Sentinel), standing + 4 attack poses | `public/assets/guardian/hd/guardian-<id>.webp` + `.json`, sheets `art-src/guardians/incoming/<id>.png`, brief `art-src/guardians/VAULT_WAVE_2.md` | Cursor image generation, Dec 2026, on green, keyed, split and packed by `art-src/guardians/build_guardian.py` | Generated for this project; no third-party or Tap Titans material |
| Vault slash trails (20) and Trailblazer | `public/assets/fx/trails/<id>.webp`, sources `art-src/cosmetics/incoming/vault-trails/<id>.png`, `art-src/cosmetics/incoming/trailblazer-trail.png`, brief `art-src/cosmetics/VAULT_TRAILS.md` | Cursor image generation, Dec 2026 (full-size repaints of the 128 px Vault attack effects), keyed by `scripts/paint_fx_to_webp.py --keep-color` | Generated for this project; no third-party or Tap Titans material |
| Vault set auras as worn cosmetics (20) | `public/assets/fx/cosmetics/<auraId>.webp` | The painted gear auras (`public/assets/guardian/hd/gear/<auraId>.png`), trimmed and centred on 512 px | Same art as the gear row; no new artwork |
| Founder Border (Supporter Pack, not wired yet) | `art-src/cosmetics/incoming/founder-border.png` | Cursor image generation, Dec 2026 | Generated for this project; no third-party or Tap Titans material |
| Mipmapped atlases for the 17 painted Guardians and companions | `public/assets/companions/hd/<id>.webp` (512x512, figure at top-left) + `.json`; full-size originals in `art-src/hd_mip/full/` | Resampled with Lanczos from the full-size paintings by `art-src/hd_mip/build.py`, which also rewrites `imgScale` in the HD layouts. Hero portraits are re-cropped from the same originals with `python3 art-src/hd_guardians/build.py --portraits` | Same paintings as the rows above; no new artwork |
| Painted companions (12: Kael, Lyra, Thorne, Seraphina, Vex, Darius, Brannoc, Sylvara, Nerith, Ysolde, Orin, Morrigan) | `public/assets/companions/<id>.png` + `.json`, rigs in `src/rendering/art/companions/layouts.json` | Modular-parts character sheets (`Tap_Guardians_Characters_batch_01/02`, 1055 px wide) supplied by the project owner (`art-src/companion-sheets/<id>.png`), cut into half-size atlases by `art-src/companions.py` and posed as animated rigs (per-companion specs in `art-src/companion_specs/`, boxes read off each sheet in `_humanoid.py` coordinates) | Supplied by the project owner; only art they made or have rights to may be added. Companions are drawn small on the battlefield, so fine detail only shows in the gallery view. Legs are cut as one piece per leg, so the walk is a gentle sway rather than a stride |
| Companion fallback | `src/rendering/art/heroArt.ts`, `src/content/companions.ts` | Drawn in code with the monster rig (`heroBlueprint`, `companionArtDef`) | Original, project code. **Temporary placeholder art**, used only if a companion atlas fails to load |
| Slash trails (7) | `public/assets/fx/trails/<trailId>.webp`, loaded as `fx-trail-<trailId>` | Cursor-generated Dec 2026 (steel, ember, frost, void, gilded, lantern, candy-cane-arc), keyed by `scripts/paint_fx_to_webp.py`. Untinted when painted; otherwise tinted `FX.slash` | Generated for this project; no third-party or Tap Titans material |
| Boss barriers | `public/assets/fx/barriers/{crystal,seal,shadow,shield}.webp` | Cursor-generated Dec 2026, keyed by `scripts/paint_fx_to_webp.py`. Shadow barrier repainted Dec 2026 with a brighter violet rim for contrast on dark battlefields; count pips stay drawn on top | Generated for this project |
| iPhone app icon and launch screen | `ios-app/assets/icon-only.png` (1024×1024, a 1024 px Cursor repaint (Dec 2026)), `splash.png` / `splash-dark.png` (the 1024 px icon on #0b0812) | Made in this repo from `public/icon-512-v2.png`, Dec 2026; Xcode sizes generated by @capacitor/assets at build time | Generated for this project; no third-party or Tap Titans material |
| Google Play / install assets | `public/icon-maskable-512.png` (the app icon at 76% on its own background, for Android's adaptive crops); `public/screenshots/play-{1,3,5}.webp` (540×960, from the Google Play store images) | Made in this repo from `icon-512-v2.png` and the store screenshots, Dec 2026 | Generated for this project; no third-party or Tap Titans material |
| Arena league badges and Gladiator Border (7) | `public/assets/ui/arena/league-<id>.webp` (bronze, silver, gold, platinum, diamond, mythic), manifest `public/assets/ui/arena/manifest.json`; `public/assets/ui/cosmetics/gladiator-border.webp` | Cursor image generation, Dec 2026 (glossy painted mobile UI matched to `menu-arena.webp`). Drawn CSS badge and border remain as fallbacks | Generated for this project; no third-party or Tap Titans material |
| Arena battlefields (3) | `public/assets/ui/arena/arena-floor-sky.webp`, `arena-floor-ember.webp`, `arena-floor-grove.webp` (each 1080×1920) | Cursor image generation, Dec 2026 (steep three-quarter painted floors: Sky Citadel, Ember Pit, Moonlit Grove Ring); Arena fights rotate between them | Generated for this project; no third-party or Tap Titans material |
| New companions (Aurelion, Veyra, Malachar): battle paintings, cards and evolved forms | `art-src/new_companions/<id>.png` (full size), `public/assets/companions/hd/<id>.webp` + `.json` (512 atlas built by `art-src/new_companions/build.py`), `public/assets/companions/<id>-card.jpg`, `public/assets/ui/companions/evolved/<id>-2.webp` / `-3.webp` | Cursor image generation, Dec 2026, in the style of the HD companion paintings | Generated for this project; no third-party or Tap Titans material |
| Interface icons | `src/ui/icons.ts`, currency art in `public/assets/ui/{gold,crystal,key}.webp`, HUD glyphs in `public/assets/ui/hud/` | Nav and ability glyphs are painted WebPs or inline SVG; gold / crystal / key use painted WebP icons from `art-src/ui/icon-sheet.jpg`. HUD sword/crit/shield/skull/lock/flag/armor/aura/trail/heart/essence are optional painted icons via `paintedArt` group `hud`. Evolution Essence (`essence.webp`) is Cursor generation, keyed by `scripts/paint_to_webp.py` | Currency and HUD painted icons are production art for this project; chevron/close/menu/retreat stay SVG. Generated for this project; no third-party or Tap Titans material |
| App icons | `public/favicon-v2.png`, `apple-touch-icon-v2.png`, `icon-192-v2.png`, `icon-512-v2.png` | Supplied by the project owner (Tap Guardians logo) | Project-owned |
| Sound effects, tap sounds, music styles and the 16 songs (`src/audio/songs.ts`) | `src/audio/AudioEngine.ts`, `src/audio/musicStyles.ts`, `src/audio/tapSounds.ts` | Layered synthesized SFX and songs at runtime with Web Audio; no sample packs (except the recorded music row below) | Original, project code. No third-party audio, so no copyright or attribution obligations |
| Recorded music, 8 tracks (Magician Village, Peaceful Ville, Village of Snow, Hot Springs Town, Heavy Dungeon, Hope, Heartfelt Battle, The Final Battle) | `public/assets/music/<id>.mp3`, credits in `public/assets/music/CREDITS.txt`, data in `src/audio/recordings.ts` | Found on OpenGameArt.org and downloaded from each track's page, then levelled to -23 LUFS and encoded as MP3, which every iPhone can play. Authors: beardalaxy, Bobjt, zesona (Chris Murphy), Kistol, MintoDog (2), request, skrjablin | CC0 1.0 public domain dedication by each author, as stated on its OpenGameArt page. No attribution required, credited anyway. Only played by the Real recordings music style and fetched on demand |
| Cinzel font | `@fontsource/cinzel` | Google Fonts via Fontsource, self-hosted | SIL Open Font License 1.1 |
| Lilita One font | `@fontsource/lilita-one` | Google Fonts via Fontsource, self-hosted | SIL Open Font License 1.1 |

## Source sheets

Gear pipeline sources (`art-src/gear_art/{incoming,originals,clean}/`, Guardian reference PNGs) and
`art-src/hd_mip/full/` are not tracked on the main branch so publishes stay under the host size limit;
rebuild scripts and status docs in `art-src/gear_art/` remain. The supplied part sheets
(`art-src/sheets/` for monsters, `art-src/bg-sheets/` for realm scenes, `art-src/companion-sheets/` for companions) are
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


## Chest art

Painted chest sprites for all five tiers live in `public/assets/ui/chests/` as closed `<tier>.webp` and open `<tier>-open.webp` (wooden, bronze, silver, golden, celestial). They are original art made for Tap Guardians (Cursor image generation, then keyed and exported to 512×512 WebP with transparency). Each open sprite was then scaled and shifted so its chest body lines up with the closed one (the golden pair was shrunk slightly so its open lid fits the frame), which keeps the chest from jumping when the reveal swaps them. Enabled via `public/assets/ui/chests/manifest.json`. `src/ui/chestArt.ts` remains the fallback for any tier not listed in the manifest.

## Frostfall Christmas (painted)

Event monsters and cosmetics for the Frostfall Christmas season (13 Dec 2026 to 7 Jan 2027 UTC).

| File | Location | Source | Licence |
| ---- | -------- | ------ | ------- |
| `gingerbread-brute.webp` + `.json` | `public/assets/monsters/hd/` | Cursor image generation on flat green, keyed by `art-src/hd_monsters/build.py` / `chroma_key.py`; sources in `art-src/hd_monsters/season-src/` (gitignored) | Generated for this project; no third-party or Tap Titans material |
| `frost-sprite.webp` + `.json` | same | same | same |
| `coal-imp.webp` + `.json` | same | same | same |
| `snowman-golem.webp` + `.json` | same | same | same |
| `krampus.webp` + `.json` | same (boss-tier) | same; original folklore-inspired design, not any film or brand likeness | same |
| `candy-cane-arc.webp` | `public/assets/fx/trails/` | Cursor generation on black, luminance-to-alpha via `scripts/paint_fx_to_webp.py` (`--keep-color`); own red/white colours, drawn untinted | same |
| `frostfall-aura.webp` | `public/assets/fx/cosmetics/` | Cursor generation, keyed with keep-colour and a clear centre hole; loaded as `fx-cos-frostfall-aura` | same |
| `frostfall-border.webp` | `public/assets/ui/cosmetics/` | Cursor generation, dark-key to transparent WebP for `GameUI.applyPortraitBorder` | same |
| `snowflake.webp`, `present.webp` | `public/assets/ui/season/` | Cursor generation keyed to 256×256 WebP; `present.webp` is a solid deep-red gift with gold-trimmed green ribbon (green-screen key, Dec 2026). Used by `SeasonPanel` via `fillArtSlot(..., 'season', ...)` | same |
| `banner.webp` | `public/assets/ui/season/` | Cursor generation, opaque 1024×400 wintry header with darkened edges for title readability; `.ev-hero--painted` background | same |

Layouts for the five monsters live in `src/rendering/art/monsters/sprites/layouts.hd.json`. While the season
runs, `preloadMonsterSprites` queues them next to the shared special encounters.

## Moonrise Festival (painted)

Event monsters and cosmetics for the Moonrise Festival (8 Jan 2027 to 21 Feb 2027 UTC).

| File | Location | Source | Licence |
| ---- | -------- | ------ | ------- |
| `lantern-wisp.webp` + `.json` | `public/assets/monsters/hd/` | Cursor image generation, Dec 2026, on flat green, keyed by `art-src/hd_monsters/build.py` / `chroma_key.py`; sources in `art-src/hd_monsters/season-src/` (gitignored) | Generated for this project; no third-party or Tap Titans material |
| `firecracker-imp.webp` + `.json` | same | same | same |
| `paper-dragon.webp` + `.json` | same | same | same |
| `jade-lion.webp` + `.json` | same | same | same |
| `moon-dragon.webp` + `.json` | same (boss-tier) | same; original design, not any film or brand likeness | same |
| `firework-arc.webp` | `public/assets/fx/trails/` | Cursor image generation, Dec 2026, on black, luminance-to-alpha via `scripts/paint_fx_to_webp.py` (`--keep-color`); red-to-gold firework arc, drawn untinted | same |
| `moonrise-aura.webp` | `public/assets/fx/cosmetics/` | Cursor image generation, Dec 2026, keyed with keep-colour and a clear centre hole; loaded as `fx-cos-moonrise-aura` | same |
| `moonrise-border.webp` | `public/assets/ui/cosmetics/` | Cursor image generation, Dec 2026, dark-key to transparent WebP for `GameUI.applyPortraitBorder` | same |
| `moonrise-lantern.webp`, `moonrise-envelope.webp` | `public/assets/ui/season/` | Cursor image generation, Dec 2026, keyed to 256×256 WebP (paper lantern currency, red envelope with a blank gold seal) | same |
| `moonrise-banner.webp` | `public/assets/ui/season/` | Cursor image generation, Dec 2026, opaque 1024×400 lantern-festival header with darkened edges for title readability | same |

Layouts for the five monsters live in `src/rendering/art/monsters/sprites/layouts.hd.json`.

## Rift enemies (painted)

Rift stage enemies use their own HD paintings in `public/assets/monsters/hd/` (`rift-shade`, `void-hound`,
`prism-leech`, `frost-echo`, `ember-husk`, `drowned-echo`, `null-stalker`, `shard-mite`, `riven-knight`,
`rift-maw`). Original art made for Tap Guardians (Cursor image generation, then chroma-keyed via
`art-src/hd_monsters/build.py`). Source JPGs live under `art-src/hd_monsters/rift-src/` (gitignored).
`RIFT_ENEMIES` in `src/content/rift.ts` points `art` at these ids with `tint: 0xffffff`.

## Rift bosses (painted)

Rift Bosses use boss-tier HD paintings in the same folder (`rift-glyph-warden`, `rift-mirror-twins`,
`rift-storm-herald`, `rift-hive-mother`, `rift-clockwork-titan`, `rift-void-weaver`, `rift-frost-colossus`,
`rift-bone-choir`, `rift-eclipse-serpent`, `rift-sovereign`), built the same way from `rift-src/`.
`RIFT_BOSSES` points `art` at these ids with `tint: 0xffffff`. Boss-fight overlays sit over the battle area:
painted tap icons in `public/assets/ui/rift/` (`glyph`, `egg`, `gear`, `skull`, `orb`, `mash`, `strike`
WebPs, Cursor-generated then keyed) are used as `background-image` on `.rift-glyph`, `.rift-egg`,
`.rift-gear`, `.rift-skull`, `.rift-orb`, `.rift-mash` and `.rift-beat-core`; numbers / STRIKE label and
lit / done / urgent / stunned states stay in CSS. Twin hitboxes and the closing storm ring stay CSS shapes.
The Rift top-bar button uses a painted portal icon (`public/assets/ui/rift/portal.webp`, Cursor-generated
then keyed by `scripts/paint_to_webp.py`). Lobby hero portals still use CSS.

## Painted UI icons (Skills, Rift Boons, Tower, Journal, ranks)

Optional painted WebPs loaded by `src/ui/paintedArt.ts` from per-group manifests
`public/assets/ui/<group>/manifest.json`. Missing ids keep the drawn SVG (`src/ui/paintedIcons.ts`,
`src/ui/skillIcons.ts`). Cursor-generated Dec 2026, chroma-keyed and sized by
`scripts/paint_to_webp.py` (icons 512×512 under ~70 KB; tree backgrounds 768×1152 under ~140 KB).
Project-owned temporary art; no third-party or Tap Titans material. Source PNGs are not tracked.

| Group | Path | Count |
| ----- | ---- | ----- |
| Path emblems | `public/assets/ui/skills/paths/` | 6 |
| Skill nodes | `public/assets/ui/skills/nodes/` | 54 (including the 6 Ascendant path-8 nodes) |
| Stat icons | `public/assets/ui/skills/stats/` | 13 |
| Tree backgrounds | `public/assets/ui/skills/trees/` | 6 |
| Rebirth portal | `public/assets/ui/skills/rebirth/portal.webp` | 1 |
| Daily Rewards banner | `public/assets/ui/daily/banner.webp` (+ optional `gold`, `key`, `crystal`) | 1 (`banner`; Cursor-generated Dec 2026, opaque 1024×320 treasure alcove; same licence as other generated art) |
| Welcome Back banner | `public/assets/ui/offline/banner.webp` | 1 (`banner`; Cursor-generated Dec 2026, opaque 1024×320 night camp; same licence as other generated art) |
| Evolved companion portraits (Awakened `-2` and Transcendent `-3` for all 12 companions) | `public/assets/ui/companions/evolved/<id>-2.webp`, `<id>-3.webp` | 24 of 24 |
| Constellations | `public/assets/ui/skills/ascension/<id>.webp` | 6 of 6 |
| Boon families | `public/assets/ui/rift/boon-families/` | 14 |
| Fusions | `public/assets/ui/rift/fusions/` | 15 |
| Tower | `public/assets/ui/tower/` | 4 (modes + crown); `hard.webp` repainted brighter with red lightning (Dec 2026) |
| Achievement badges | `public/assets/ui/journal/achievements/` | 10 |
| Title emblems | `public/assets/ui/journal/titles/` | 28; `riftborn.webp` repainted without letterforms (Dec 2026); 15 added (Cursor image generation, Dec 2026). Generated for this project; no third-party or Tap Titans material |
| Leaderboard medals | `public/assets/ui/ranks/` | 3 |
| HUD glyphs | `public/assets/ui/hud/` | 11 (adds Evolution Essence; Cursor generation, same licence as other generated art) |
| Arcade (orbs, fallers, runes) | `public/assets/ui/arcade/` | 11; `rune-sun.webp` repainted as a sun disc (no letter, Dec 2026) |
| Arcade game icons (4) | `public/assets/ui/arcade/game-<id>.webp` | Cursor image generation, Dec 2026; generated for this project, no third-party or Tap Titans material |
| Crystal Shop offers | `public/assets/ui/shop/` | 9 |
| Exclusive borders | `public/assets/ui/cosmetics/` | 7 (`eternity-border`, `founder-border`, `frostfall-border`, `gladiator-border`, `laurel-border`, `moonrise-border`, `pantheon-border`); Cursor image generation, Dec 2026. Generated for this project; no third-party or Tap Titans material |
| Season event | `public/assets/ui/season/` | 3 (`snowflake`, `present`, `banner`) |
| Realm story illustrations (14) | `public/assets/ui/stories/<realmId>.webp` | 14; Cursor image generation, Dec 2026; opaque 1280×720 WebP, each under 250 KB. Generated for this project; no third-party or Tap Titans material |

## Combat FX / trails / barriers (painted)

Optional Phaser textures under `public/assets/fx/` with per-folder `manifest.json`. `BootScene` loads listed
WebPs before `ensureTexture` bakes procedural fallbacks (`src/rendering/art/paintedFx.ts`). Source JPGs are
not tracked; convert with `scripts/paint_fx_to_webp.py` (luminance-to-alpha on black).
