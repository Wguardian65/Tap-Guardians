#!/usr/bin/env python3
"""Builds the high-resolution monster art: keys the generated paintings, writes one WebP + atlas JSON per monster
and the matching rig layouts.

Usage: python3 art-src/hd_monsters/build.py SOURCE_DIR [monster-id ...] [--layouts-only]
SOURCE_DIR holds the generated paintings as m-<id>.jpg (flat green or magenta background, see manifest.py).
The old part-sheet atlases stay in public/assets/monsters and are used again if HD_MONSTERS is switched off.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from chroma_key import key  # noqa: E402
from manifest import MANIFEST  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / 'public/assets/monsters/hd'
LAYOUTS = ROOT / 'src/rendering/art/monsters/sprites/layouts.json'
OUT_LAYOUTS = ROOT / 'src/rendering/art/monsters/sprites/layouts.hd.json'
MAX_SIDE = 768
MAX_HEIGHT = 480

ARCHETYPE_OVERRIDE = {
    'gilded-mimic': 'golem', 'crystal-mimic': 'golem', 'rift-walker': 'wraith', 'mana-wraith': 'wraith',
    'time-phantom': 'wraith', 'vault-keeper': 'golem', 'mimic-chest': 'chest', 'nhal-zeroth': 'wraith',
    'rift-shade': 'wraith', 'void-hound': 'beast', 'prism-leech': 'serpent', 'frost-echo': 'wraith',
    'ember-husk': 'golem', 'drowned-echo': 'wraith', 'null-stalker': 'beast', 'shard-mite': 'elemental',
    'riven-knight': 'knight', 'rift-maw': 'beast',
    'rift-glyph-warden': 'golem', 'rift-mirror-twins': 'knight', 'rift-storm-herald': 'serpent',
    'rift-hive-mother': 'beast', 'rift-clockwork-titan': 'golem', 'rift-void-weaver': 'wraith',
    'rift-frost-colossus': 'golem', 'rift-bone-choir': 'golem', 'rift-eclipse-serpent': 'serpent',
    'rift-sovereign': 'elemental',
    'gingerbread-brute': 'golem', 'frost-sprite': 'elemental', 'coal-imp': 'wraith',
    'snowman-golem': 'golem', 'krampus': 'beast',
}
FALLBACK_REF = {
    'nhal-zeroth': (300, 430, 40),
    'rift-shade': (267, 426, 34),
    'void-hound': (558, 396, 0),
    'prism-leech': (530, 480, 0),
    'frost-echo': (296, 461, 36),
    'ember-husk': (350, 448, 0),
    'drowned-echo': (276, 466, 34),
    'null-stalker': (503, 356, 0),
    'shard-mite': (342, 464, 40),
    'riven-knight': (312, 384, 0),
    'rift-maw': (399, 414, 0),
    'rift-glyph-warden': (307, 480, 0),
    'rift-mirror-twins': (322, 480, 10),
    'rift-storm-herald': (485, 376, 0),
    'rift-hive-mother': (307, 480, 0),
    'rift-clockwork-titan': (322, 480, 10),
    'rift-void-weaver': (485, 376, 0),
    'rift-frost-colossus': (307, 480, 0),
    'rift-bone-choir': (322, 480, 10),
    'rift-eclipse-serpent': (485, 376, 0),
    'rift-sovereign': (339, 480, 40),
    'gingerbread-brute': (320, 430, 0),
    'frost-sprite': (280, 320, 40),
    'coal-imp': (260, 360, 10),
    'snowman-golem': (300, 460, 0),
    'krampus': (340, 480, 0),
    'lantern-wisp': (280, 320, 40),
    'firecracker-imp': (260, 360, 10),
    'paper-dragon': (500, 360, 0),
    'jade-lion': (320, 440, 0),
    'moon-dragon': (520, 400, 0),
    'gear-golem': (340, 460, 0),
    'steam-wraith': (280, 420, 30),
    'brass-sentinel': (320, 450, 0),
    'cog-spider': (480, 360, 0),
    'furnace-automaton': (340, 450, 0),
    'iron-overseer': (380, 480, 0),
    'moon-ghoul': (320, 430, 0),
    'crimson-wraith': (280, 440, 30),
    'gargoyle-sentry': (360, 420, 10),
    'blood-hound': (480, 340, 0),
    'crimson-knight': (320, 450, 0),
    'crimson-countess': (380, 480, 20),
    'bloom-golem': (340, 460, 0),
    'spore-wisp': (260, 360, 40),
    'petal-mantis': (360, 420, 0),
    'dream-moth': (420, 360, 20),
    'vine-hydra': (480, 400, 0),
    'somnia': (380, 480, 0),
    'obsidian-knight': (320, 450, 0),
    'glass-wraith': (280, 430, 30),
    'throne-guard': (350, 460, 0),
    'molten-hound': (480, 340, 0),
    'shadow-drake': (500, 380, 0),
    'obsidian-king': (380, 480, 10),
    'wb-worldeater': (420, 480, 0),
    'wb-archon': (400, 480, 0),
    'wb-obsidian': (400, 480, 0),
    'wb-nightmare': (360, 480, 36),
}
GLOW = {'elemental', 'wraith'} | {
    'crystal-golem', 'lava-golem', 'crystal-mimic', 'gilded-golem', 'shard-colossus', 'spire-golem', 'sandstone-sentinel',
    'rift-glyph-warden', 'rift-clockwork-titan', 'rift-frost-colossus', 'rift-bone-choir', 'rift-sovereign',
    'gingerbread-brute', 'snowman-golem', 'krampus',
    'moon-dragon', 'jade-lion',
    'wb-worldeater', 'wb-archon', 'wb-obsidian', 'wb-nightmare',
}

IDLE = {
    'knight': dict(sy=0.011, sx=0.005, scaleSpeed=1.3, rot=0.007, rotSpeed=0.9),
    'golem': dict(sy=0.009, sx=0.005, scaleSpeed=0.9, rot=0.005, rotSpeed=0.6),
    'treant': dict(sy=0.012, sx=0.006, scaleSpeed=1.0, rot=0.012, rotSpeed=0.7),
    'beast': dict(sy=0.016, sx=0.006, scaleSpeed=1.9, rot=0.009, rotSpeed=1.2, x=2.5, moveSpeed=0.9),
    'serpent': dict(sy=0.014, sx=0.01, scaleSpeed=1.4, rot=0.028, rotSpeed=1.1, x=4, moveSpeed=0.8),
    'wraith': dict(sy=0.014, sx=0.012, scaleSpeed=1.2, rot=0.022, rotSpeed=0.9, y=-9, moveSpeed=1.3),
    'elemental': dict(sy=0.03, sx=0.03, scaleSpeed=1.6, rot=0.014, rotSpeed=0.8, y=-8, moveSpeed=1.4),
    'chest': dict(sy=0.026, sx=0.012, scaleSpeed=2.2, rot=0.018, rotSpeed=1.7),
}


def archetypes() -> dict[str, str]:
    text = (ROOT / 'src/content/monsters.ts').read_text()
    return dict(re.findall(r"id: '([a-z-]+)'[^\n]*?archetype: '([a-z]+)'", text))


def build(ids: list[str], src: Path, layouts_only: bool = False) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    legacy = json.loads(LAYOUTS.read_text())
    arche = archetypes()
    docs = json.loads(OUT_LAYOUTS.read_text()) if OUT_LAYOUTS.exists() else {}
    for mid in ids:
        _aspect, kcol, _desc = MANIFEST[mid]
        if layouts_only:
            w, h = Image.open(OUT_DIR / f'{mid}.webp').size
        else:
            path = src / f'm-{mid}.jpg'
            if not path.exists():
                alt = {'hollow-wolf': 'mon-test-wolf.jpg', 'blight-queen': 'mon-test-queen.jpg'}.get(mid)
                path = src / alt if alt else path
            im = key(str(path), kcol)
            k = MAX_SIDE / max(im.size)
            if k < 1:
                im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            im.save(OUT_DIR / f'{mid}.webp', 'WEBP', quality=86, alpha_quality=100, method=4)
            w, h = im.size
        frame = {'x': 0, 'y': 0, 'w': w, 'h': h}
        (OUT_DIR / f'{mid}.json').write_text(json.dumps({
            'frames': {'body': {'frame': frame, 'rotated': False, 'trimmed': False,
                                'spriteSourceSize': frame, 'sourceSize': {'w': w, 'h': h}}},
            'meta': {'image': f'{mid}.webp', 'format': 'RGBA8888', 'size': {'w': w, 'h': h}, 'scale': '1'},
        }))
        old = legacy.get(mid)
        ow, oh, hover = (old['width'], old['height'], old.get('hover', 0)) if old else FALLBACK_REF[mid]
        s = (ow * oh / (w * h)) ** 0.5
        s = min(s, 700 / w, MAX_HEIGHT / h)
        height, width = round(h * s), round(w * s)
        style = ARCHETYPE_OVERRIDE.get(mid) or arche[mid]
        parts = [{'name': 'body', 'img': 'body', 'x': 0, 'y': 0, 'ox': 0.5, 'oy': 1.0, 'idle': dict(IDLE[style])}]
        if mid in GLOW or style in ('elemental', 'wraith'):
            parts.append({'name': 'glow', 'img': 'body', 'parent': 'body', 'x': 0, 'y': 0, 'ox': 0.5, 'oy': 1.0,
                          'blend': 'add', 'alpha': 0.1, 'noFlash': True,
                          'idle': {'alpha': 0.09, 'alphaSpeed': 1.7 if style != 'golem' else 1.1}})
        docs[mid] = {
            'monster': mid, 'unit': round(s, 4), 'imgScale': round(s, 4), 'hover': hover,
            'height': height, 'width': width, 'center': {'x': 0, 'y': round(-height / 2, 1)},
            'radius': {'x': round(width * 0.33, 1), 'y': round(height * 0.35, 1)}, 'parts': parts,
        }
        print(mid, f'{w}x{h}', f'-> {width}x{height} (was {ow}x{oh})', style)
    OUT_LAYOUTS.write_text(json.dumps(docs, indent=1) + '\n')


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    src = Path(args[0])
    ids = args[1:] or list(MANIFEST)
    build(ids, src, '--layouts-only' in sys.argv)
