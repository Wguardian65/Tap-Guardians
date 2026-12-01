"""Fit each painted Guardian and companion into a 512x512 power-of-two atlas so WebGL can mipmap it.

The paintings were 704-768 px tall but are drawn about 110-330 device pixels tall, and shrinking them that far
without mipmaps made them look crunchy. The full-size paintings are kept in `art-src/hd_mip/full/` and this script
always resamples from there, so it can be re-run safely.
"""
import json
import shutil
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
HD = ROOT / 'public/assets/companions/hd'
FULL = Path(__file__).resolve().parent / 'full'
LAYOUTS = ROOT / 'src/rendering/art/companions/layouts.hd.json'
SIDE = 512


def main() -> None:
    FULL.mkdir(exist_ok=True)
    layouts = json.loads(LAYOUTS.read_text())
    for cid, layout in layouts.items():
        src = FULL / f'{cid}.webp'
        if not src.exists():
            shutil.copy(HD / f'{cid}.webp', src)
        full = Image.open(src).convert('RGBA')
        k = min(SIDE / full.width, SIDE / full.height)
        w, h = round(full.width * k), round(full.height * k)
        canvas = Image.new('RGBA', (SIDE, SIDE), (0, 0, 0, 0))
        canvas.paste(full.resize((w, h), Image.LANCZOS), (0, 0))
        canvas.save(HD / f'{cid}.webp', 'WEBP', quality=92, alpha_quality=100, method=6)
        atlas = {
            'frames': {'body': {'frame': {'x': 0, 'y': 0, 'w': w, 'h': h}, 'rotated': False, 'trimmed': False,
                                'spriteSourceSize': {'x': 0, 'y': 0, 'w': w, 'h': h}, 'sourceSize': {'w': w, 'h': h}}},
            'meta': {'image': f'{cid}.webp', 'format': 'RGBA8888', 'size': {'w': SIDE, 'h': SIDE}, 'scale': '1'},
        }
        (HD / f'{cid}.json').write_text(json.dumps(atlas, indent=1))
        world_per_px = layout['height'] / h
        layout['imgScale'] = round(world_per_px, 6)
        layout['unit'] = round(world_per_px, 6)
        print(cid, full.size, '->', (w, h))
    LAYOUTS.write_text(json.dumps(layouts, indent=1) + '\n')


if __name__ == '__main__':
    main()
