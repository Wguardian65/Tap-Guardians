#!/usr/bin/env python3
"""Builds the square card portrait used in the Familiars tab from each familiar's rig preview.

Run `python3 art-src/familiars.py` first (it writes the previews), then `python3 art-src/familiar_portraits.py`.
Writes public/assets/familiars/<id>-card.jpg (192x192).
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PREVIEWS = Path('/tmp/familiar-previews')
OUT = ROOT / 'public' / 'assets' / 'familiars'
BG = (31, 27, 44)

IDS = sorted(p.stem.replace('_', '-') for p in (ROOT / 'art-src' / 'familiar_specs').glob('*.py') if not p.name.startswith('_'))

for cid in IDS:
    src = PREVIEWS / f'{cid}.png'
    im = Image.open(src).convert('RGB')
    a = np.asarray(im).astype(int)
    bg = a[2, 2]
    diff = np.abs(a - bg).sum(axis=2) > 40
    full = diff.mean(axis=1) > 0.9
    diff[full] = False
    ys, xs = np.where(diff)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    side = int(max(x1 - x0, y1 - y0) * 1.12)
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    canvas = Image.new('RGB', (side, side), BG)
    fig = Image.fromarray(np.where(diff[..., None], a, np.array(BG)).astype('uint8')).crop((x0, y0, x1, y1))
    mask = Image.fromarray((diff[y0:y1, x0:x1] * 255).astype('uint8'))
    canvas.paste(im.crop((x0, y0, x1, y1)), ((side - (x1 - x0)) // 2, (side - (y1 - y0)) // 2), mask)
    canvas.resize((192, 192), Image.LANCZOS).save(OUT / f'{cid}-card.jpg', quality=86, optimize=True)
    print(cid)
