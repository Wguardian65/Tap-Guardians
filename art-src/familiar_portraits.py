#!/usr/bin/env python3
"""Crops the painted figure from each supplied familiar sheet into the square card portrait used in the Familiars tab.

Run from the repo root: python3 art-src/familiar_portraits.py
Writes public/assets/familiars/<id>-card.jpg (192x192).
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHEETS = ROOT / 'art-src' / 'familiar-sheets'
OUT = ROOT / 'public' / 'assets' / 'familiars'

# (left, top, right, bottom) on the source sheet. The light sheets keep the figure on the left; the dark sheets run the
# figure across the top under the title banner.
BOX = {
    'kael-bladeborn': (0, 116, 205, 321),
    'lyra-moonweaver': (0, 116, 205, 321),
    'thorne-iron-sentinel': (0, 116, 205, 321),
    'seraphina-flamecaller': (0, 116, 205, 321),
    'vex-shadow-archer': (0, 116, 205, 321),
    'darius-soul-knight': (0, 116, 205, 321),
    'brannoc-stormhound': (60, 84, 244, 268),
    'sylvara-thornwarden': (100, 84, 284, 268),
    'nerith-tidecaller': (150, 84, 334, 268),
    'ysolde-glassmaiden': (120, 84, 304, 268),
    'orin-the-unbroken': (95, 84, 279, 268),
    'morrigan-void-regent': (125, 84, 309, 268),
}

for cid, box in BOX.items():
    im = Image.open(SHEETS / f'{cid}.png').convert('RGB').crop(box).resize((192, 192), Image.LANCZOS)
    im.save(OUT / f'{cid}-card.jpg', quality=86, optimize=True)
    print(cid)
