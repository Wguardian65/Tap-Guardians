#!/usr/bin/env python3
"""Assembles the sliced parts into animated rigs.

Each layout (layout_defs.py) lists parts in draw order with absolute rest positions (design pixels, origin
at the feet, y up is negative). This script converts them to pivot-relative offsets in world units, writes
src/rendering/art/monsters/sprites/layouts.json and renders a rest-pose preview PNG per monster.

Usage: python3 art-src/layouts.py [monster-id ...] [--preview-dir DIR]
"""
import importlib.util
import json
import sys
from pathlib import Path

from layout_core import LAYOUTS, OUT, measure, render

ROOT_LAYOUTS = Path(__file__).resolve().parent / 'layout_specs'
import layout_defs  # noqa: F401,E402  (shared helpers and the original layouts)

for _path in sorted(ROOT_LAYOUTS.glob('*.py')):
    _spec = importlib.util.spec_from_file_location(_path.stem, _path)
    _mod = importlib.util.module_from_spec(_spec)
    _spec.loader.exec_module(_mod)

if __name__ == '__main__':
    args = sys.argv[1:]
    preview = Path('/tmp/layout-previews')
    if '--preview-dir' in args:
        i = args.index('--preview-dir')
        preview = Path(args[i + 1])
        del args[i : i + 2]
    write = '--no-write' not in args
    args = [a for a in args if a != '--no-write']
    preview.mkdir(parents=True, exist_ok=True)
    docs = json.loads(OUT.read_text()) if OUT.exists() else {}
    for mid, fn in LAYOUTS.items():
        if args and mid not in args:
            continue
        lay, doc = fn()
        x0, y0, x1, y1 = measure(lay, doc)
        u = lay.unit
        shift = -(x0 + x1) / 2
        for p in doc['parts']:
            if 'parent' not in p:
                p['x'] = round(p['x'] + shift * u, 2)
        doc['width'] = round((x1 - x0) * u)
        doc['height'] = round(-y0 * u)
        doc['center'] = {'x': 0, 'y': round(y0 * u / 2, 1)}
        print(mid, 'bbox', (x0, y0, x1, y1), 'height', doc['height'], 'width', doc['width'])
        docs[mid] = doc
        path = preview / f'{mid}.png'
        bounds = (int(x0 + shift - 40), int(y0 - 40), int(x1 + shift + 40), int(y1 + 40))
        render(lay, doc, path, bounds=bounds)
        from PIL import Image
        im = Image.open(path)
        k = min(2.5, 720 / max(im.size))
        im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS).save(path)
        print('built', mid, len(doc['parts']), 'parts')
    if write:
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps(docs, indent=1))
