#!/usr/bin/env python3
"""Builds the high-resolution companion art: keys the generated paintings, writes one WebP + atlas JSON per companion,
the matching rig layouts and the square card portraits.

Usage: python3 art-src/hd_companions/build.py SOURCE_DIR [companion-id ...]
SOURCE_DIR holds the generated paintings as c-<id>.jpg on a flat green (or magenta, see MAGENTA) background.
Each painting was generated from the old part-sheet figure as a reference, so the characters keep their designs.
The old atlases stay in public/assets/companions and are used again if HD_COMPANIONS is switched off.
"""
import json
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'hd_monsters'))
from chroma_key import key  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / 'public/assets/companions/hd'
CARD_DIR = ROOT / 'public/assets/companions'
LEGACY = ROOT / 'src/rendering/art/companions/layouts.json'
OUT_LAYOUTS = ROOT / 'src/rendering/art/companions/layouts.hd.json'
MAX_SIDE = 704
BODY_HEIGHT = 250
CARD = 288
CARD_BG = (31, 27, 44)

IDS = [
    'kael-bladeborn', 'lyra-moonweaver', 'thorne-iron-sentinel', 'seraphina-flamecaller', 'vex-shadow-archer',
    'darius-soul-knight', 'brannoc-stormhound', 'sylvara-thornwarden', 'nerith-tidecaller', 'ysolde-glassmaiden',
    'orin-the-unbroken', 'morrigan-void-regent',
]
MAGENTA = {'sylvara-thornwarden', 'vex-shadow-archer', 'darius-soul-knight'}
GLOW = {'lyra-moonweaver', 'seraphina-flamecaller', 'darius-soul-knight', 'sylvara-thornwarden', 'nerith-tidecaller',
        'ysolde-glassmaiden', 'morrigan-void-regent', 'thorne-iron-sentinel'}


def build(ids, src):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    legacy = json.loads(LEGACY.read_text())
    docs = json.loads(OUT_LAYOUTS.read_text()) if OUT_LAYOUTS.exists() else {}
    for cid in ids:
        im = key(str(src / f'c-{cid}.jpg'), 'magenta' if cid in MAGENTA else 'green')
        k = MAX_SIDE / max(im.size)
        if k < 1:
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        im.save(OUT_DIR / f'{cid}.webp', 'WEBP', quality=88, alpha_quality=100, method=4)
        w, h = im.size
        frame = {'x': 0, 'y': 0, 'w': w, 'h': h}
        (OUT_DIR / f'{cid}.json').write_text(json.dumps({
            'frames': {'body': {'frame': frame, 'rotated': False, 'trimmed': False,
                                'spriteSourceSize': frame, 'sourceSize': {'w': w, 'h': h}}},
            'meta': {'image': f'{cid}.webp', 'format': 'RGBA8888', 'size': {'w': w, 'h': h}, 'scale': '1'},
        }))
        old = legacy[cid]
        s = BODY_HEIGHT / h
        width = round(w * s)
        idle = dict(old['parts'][0]['idle'])
        parts = [{'name': 'torso', 'img': 'body', 'x': 0, 'y': 0, 'ox': 0.5, 'oy': 1.0, 'idle': idle}]
        if cid in GLOW:
            parts.append({'name': 'glow', 'img': 'body', 'parent': 'torso', 'x': 0, 'y': 0, 'ox': 0.5, 'oy': 1.0,
                          'blend': 'add', 'alpha': 0.07, 'noFlash': True,
                          'idle': {'alpha': 0.06, 'alphaSpeed': 1.3}})
        docs[cid] = {
            'monster': cid, 'unit': round(s, 4), 'imgScale': round(s, 4), 'hover': 0,
            'height': BODY_HEIGHT, 'width': width, 'center': {'x': 0, 'y': -BODY_HEIGHT / 2},
            'radius': {'x': round(width * 0.3, 1), 'y': round(BODY_HEIGHT * 0.3, 1)}, 'parts': parts,
        }
        card_source = im
        side = int(max(card_source.size) * 1.08)
        canvas = Image.new('RGB', (side, side), CARD_BG)
        canvas.paste(card_source, ((side - w) // 2, (side - h) // 2), card_source)
        canvas.resize((CARD, CARD), Image.LANCZOS).save(CARD_DIR / f'{cid}-card.jpg', quality=88, optimize=True)
        print(cid, f'{w}x{h}', f'-> {width}x{BODY_HEIGHT}')
    OUT_LAYOUTS.write_text(json.dumps(docs, indent=1) + '\n')


if __name__ == '__main__':
    args = sys.argv[1:]
    build(args[1:] or IDS, Path(args[0]))
