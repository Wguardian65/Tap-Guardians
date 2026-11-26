#!/usr/bin/env python3
"""Assembles the sliced parts into animated rigs.

Each layout (layout_defs.py) lists parts in draw order with absolute rest positions (design pixels, origin
at the feet, y up is negative). This script converts them to pivot-relative offsets in world units, writes
src/rendering/art/monsters/sprites/layouts.json and renders a rest-pose preview PNG per monster.

Usage: python3 art-src/layouts.py [monster-id ...] [--preview-dir DIR]
"""
import json
import sys
from pathlib import Path

from layout_core import LAYOUTS, OUT, render
import layout_defs  # noqa: F401  (registers every monster layout)

if __name__ == '__main__':
    args = sys.argv[1:]
    preview = Path('/tmp/layout-previews')
    if '--preview-dir' in args:
        i = args.index('--preview-dir')
        preview = Path(args[i + 1])
        del args[i : i + 2]
    preview.mkdir(parents=True, exist_ok=True)
    docs = json.loads(OUT.read_text()) if OUT.exists() else {}
    for mid, fn in LAYOUTS.items():
        if args and mid not in args:
            continue
        lay, doc = fn()
        docs[mid] = doc
        render(lay, doc, preview / f'{mid}.png')
        print('built', mid, len(doc['parts']), 'parts')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(docs, indent=1))
