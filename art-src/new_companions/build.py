"""Build the painted battle art for companions added after the first twelve.

Put each full-size painting (transparent PNG or WebP, the figure facing right, feet at the bottom) at
`art-src/new_companions/<id>.png` (or `.webp`). For each one this writes:

- `public/assets/companions/hd/<id>.webp` and `.json`: a 512x512 atlas with the figure at the top-left and one
  `body` frame (mipmap-friendly, like `art-src/hd_mip/build.py`);
- an entry in `src/rendering/art/companions/layouts.hd.json`: a single breathing `torso` part, plus a soft additive glow
  for casters, and weapon/glow anchors placed from the figure's proportions.

Run it again after replacing a painting; it only touches the ids listed in NEW.
"""
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
HD = ROOT / 'public/assets/companions/hd'
LAYOUTS = ROOT / 'src/rendering/art/companions/layouts.hd.json'
SIDE = 512
HEIGHT = 250  # world units, like the other companions

# id: (accent colour, caster?, muzzle as fractions of width/height from the feet-centre)
NEW = {
    'aurelion-sunforged': ('#ffcf4a', False, (0.30, 0.88)),
    'veyra-stormcaller': ('#7fe0ff', False, (0.46, 0.72)),
    'malachar-bonewarden': ('#8dffb0', True, (-0.33, 0.86)),
}


def trim(img: Image.Image) -> Image.Image:
    box = img.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
    return img.crop(box) if box else img


def main() -> None:
    layouts = json.loads(LAYOUTS.read_text())
    for cid, (accent, caster, (mx, my)) in NEW.items():
        src = next((HERE / f'{cid}{ext}' for ext in ('.png', '.webp') if (HERE / f'{cid}{ext}').exists()), None)
        if not src:
            print(f'{cid}: no painting yet, skipped')
            continue
        full = trim(Image.open(src).convert('RGBA'))
        k = min(SIDE / full.width, SIDE / full.height)
        w, h = round(full.width * k), round(full.height * k)
        canvas = Image.new('RGBA', (SIDE, SIDE), (0, 0, 0, 0))
        canvas.paste(full.resize((w, h), Image.LANCZOS), (0, 0))
        canvas.save(HD / f'{cid}.webp', 'WEBP', quality=92, alpha_quality=100, method=6)
        frame = {'x': 0, 'y': 0, 'w': w, 'h': h}
        atlas = {
            'frames': {'body': {'frame': frame, 'rotated': False, 'trimmed': False, 'spriteSourceSize': frame, 'sourceSize': {'w': w, 'h': h}}},
            'meta': {'image': f'{cid}.webp', 'format': 'RGBA8888', 'size': {'w': SIDE, 'h': SIDE}, 'scale': '1'},
        }
        (HD / f'{cid}.json').write_text(json.dumps(atlas, indent=1))
        scale = round(HEIGHT / h, 6)
        width = round(w * scale)
        parts = [{'name': 'torso', 'img': 'body', 'x': 0, 'y': 0, 'ox': 0.5, 'oy': 1.0, 'idle': {'x': 1.6, 'moveSpeed': 1.08, 'phase': 1.2}, 'bend': True}]
        if caster:
            parts.append({'name': 'glow', 'img': 'body', 'parent': 'torso', 'x': 0, 'y': 0, 'ox': 0.5, 'oy': 1.0, 'blend': 'add', 'alpha': 0.07,
                          'noFlash': True, 'idle': {'alpha': 0.06, 'alphaSpeed': 1.3}, 'bend': True})
        muzzle = {'x': round(width * mx, 1), 'y': round(-HEIGHT * my, 1)}
        layouts[cid] = {
            'monster': cid,
            'unit': scale,
            'imgScale': scale,
            'hover': 0,
            'height': HEIGHT,
            'width': width,
            'center': {'x': 0, 'y': -HEIGHT / 2},
            'radius': {'x': round(width * 0.3, 1), 'y': HEIGHT * 0.3},
            'parts': parts,
            'anchors': {
                'muzzle': muzzle,
                'glows': [
                    {**muzzle, 'r': 24, 'color': accent, 'speed': 1.4, 'a': 0.8},
                    {'x': 0.0, 'y': round(-HEIGHT * 0.86, 1), 'r': 14, 'color': accent, 'speed': 1.2, 'a': 0.5},
                ],
            },
        }
        print(cid, full.size, '->', (w, h), 'scale', scale)
    LAYOUTS.write_text(json.dumps(layouts, indent=1) + '\n')


if __name__ == '__main__':
    main()
