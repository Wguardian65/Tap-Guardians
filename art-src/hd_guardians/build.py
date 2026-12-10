#!/usr/bin/env python3
"""Builds the high-resolution Guardian art: keys the generated paintings, writes one WebP + atlas JSON per hero,
the rig layouts (appended to the companion HD layouts, which share the loader) and the card and portrait images.

Usage: python3 art-src/hd_guardians/build.py SOURCE_DIR [hero-id ...]
       python3 art-src/hd_guardians/build.py --portraits [hero-id ...]
SOURCE_DIR holds the generated paintings as g-<id>.jpg on a flat green (or magenta, see MAGENTA) background.
Each painting was generated from the old pixel-art card as a reference, so the heroes keep their designs.
The old part-sheet atlases and cards stay in place and are used again if HD_COMPANIONS / HD_CHARACTER_ART are switched off.
"""
import json
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'hd_monsters'))
from chroma_key import key  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / 'public/assets/companions/hd'
CHAR_DIR = ROOT / 'public/assets/characters/hd'
OUT_LAYOUTS = ROOT / 'src/rendering/art/companions/layouts.hd.json'
MAX_SIDE = 768
BODY_HEIGHT = 240
CARD_SIDE = 480
PORTRAIT = 256

IDS = ['crimson-reaver', 'voidcaller', 'verdant-shade', 'nightbow-ranger', 'frostward']
MAGENTA = {'verdant-shade', 'frostward'}
GLOW = {'voidcaller', 'frostward', 'nightbow-ranger', 'verdant-shade'}
# Portrait crop: (centre x, top y, side) as fractions of the painting's width/height/height.
# Measured on each painting so the face sits a little above the centre with the hood or horns in frame.
PORTRAIT_BOX = {
    'crimson-reaver': (0.46, 0.0, 0.29),
    'voidcaller': (0.45, 0.03, 0.29),
    'verdant-shade': (0.5, 0.0, 0.29),
    'nightbow-ranger': (0.54, 0.0, 0.29),
    'frostward': (0.53, 0.17, 0.29),
}


def portrait(im, cid):
    w, h = im.size
    cx, top, frac = PORTRAIT_BOX[cid]
    side = round(h * frac)
    x0, y0 = round(w * cx - side / 2), round(h * top)
    crop = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    crop.paste(im.crop((max(0, x0), y0, min(w, x0 + side), y0 + side)), (max(0, -x0), 0))
    crop.resize((PORTRAIT, PORTRAIT), Image.LANCZOS).save(
        CHAR_DIR / f'{cid}-portrait.webp', 'WEBP', quality=90, alpha_quality=100, method=4)


def build(ids, src):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    CHAR_DIR.mkdir(parents=True, exist_ok=True)
    docs = json.loads(OUT_LAYOUTS.read_text()) if OUT_LAYOUTS.exists() else {}
    for cid in ids:
        im = key(str(src / f'g-{cid}.jpg'), 'magenta' if cid in MAGENTA else 'green')
        k = MAX_SIDE / max(im.size)
        if k < 1:
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        im.save(OUT_DIR / f'{cid}.webp', 'WEBP', quality=90, alpha_quality=100, method=4)
        w, h = im.size
        frame = {'x': 0, 'y': 0, 'w': w, 'h': h}
        (OUT_DIR / f'{cid}.json').write_text(json.dumps({
            'frames': {'body': {'frame': frame, 'rotated': False, 'trimmed': False,
                                'spriteSourceSize': frame, 'sourceSize': {'w': w, 'h': h}}},
            'meta': {'image': f'{cid}.webp', 'format': 'RGBA8888', 'size': {'w': w, 'h': h}, 'scale': '1'},
        }))
        s = BODY_HEIGHT / h
        width = round(w * s)
        old = docs.get(cid, {})
        parts = old.get('parts') or [{'name': 'torso', 'img': 'body', 'x': 0, 'y': 0, 'ox': 0.5, 'oy': 1.0}]
        if cid in GLOW and not any(p['name'] == 'glow' for p in parts):
            parts.append({'name': 'glow', 'img': 'body', 'parent': 'torso', 'x': 0, 'y': 0, 'ox': 0.5, 'oy': 1.0,
                          'blend': 'add', 'alpha': 0.07, 'noFlash': True,
                          'idle': {'alpha': 0.06, 'alphaSpeed': 1.3}})
        doc = {
            'monster': cid, 'unit': round(s, 4), 'imgScale': round(s, 4), 'hover': 0,
            'height': BODY_HEIGHT, 'width': width, 'center': {'x': 0, 'y': -BODY_HEIGHT / 2},
            'radius': {'x': round(width * 0.3, 1), 'y': round(BODY_HEIGHT * 0.3, 1)}, 'parts': parts,
        }
        for extra in ('anchors', 'life'):
            if extra in old:
                doc[extra] = old[extra]
        docs[cid] = doc

        side = int(max(im.size) * 1.04)
        card = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        card.paste(im, ((side - w) // 2, (side - h) // 2), im)
        card = card.crop(((side - w) // 2, (side - h) // 2, (side + w) // 2, (side + h) // 2))
        cs = CARD_SIDE / card.height
        card.resize((round(card.width * cs), CARD_SIDE), Image.LANCZOS).save(
            CHAR_DIR / f'{cid}-card.webp', 'WEBP', quality=90, alpha_quality=100, method=4)

        portrait(im, cid)
        print(cid, f'{w}x{h}', f'-> {width}x{BODY_HEIGHT}')
    OUT_LAYOUTS.write_text(json.dumps(docs, indent=1) + '\n')


if __name__ == '__main__':
    args = sys.argv[1:]
    if args and args[0] == '--portraits':
        # Re-crops the portraits from the full-size keyed paintings kept by art-src/hd_mip.
        full = Path(__file__).resolve().parents[1] / 'hd_mip/full'
        for cid in args[1:] or IDS:
            portrait(Image.open(full / f'{cid}.webp').convert('RGBA'), cid)
    else:
        build(args[1:] or IDS, Path(args[0]))
