#!/usr/bin/env python3
"""Copies approved clean sprites from art-src/gear_art/clean/ into the game.

    python3 art-src/gear_art/promote_items.py            # every sprite in clean/
    python3 art-src/gear_art/promote_items.py id id ...  # only these base ids

Writes public/assets/guardian/hd/gear/<baseId>.png (same names and canvas sizes as before, so no
code change is needed) and rewrites src/rendering/art/gearArtMeta.ts, which lists auras whose art is
not round (a flat ring, or a tall ring with a pillar): those pulse instead of spinning, so the ring does not wobble.
"""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CLEAN = HERE / 'clean'
GEAR_DIR = ROOT / 'public/assets/guardian/hd/gear'
META = ROOT / 'src/rendering/art/gearArtMeta.ts'
GEAR = json.loads((HERE / 'gear.json').read_text())
SLOT = {b['id']: b['slot'] for b in GEAR['bases']}


def flat_auras() -> list[str]:
    out = []
    for png in sorted(GEAR_DIR.glob('*.png')):
        if SLOT.get(png.stem) != 'aura':
            continue
        box = Image.open(png).convert('RGBA').split()[-1].point(lambda v: 255 if v > 40 else 0).getbbox()
        if box and not 0.77 < (box[2] - box[0]) / max(1, box[3] - box[1]) < 1.3:
            out.append(png.stem)
    return out


def main(ids: list[str]) -> None:
    chosen = ids or sorted(p.stem for p in CLEAN.glob('*.png'))
    for base_id in chosen:
        src = CLEAN / f'{base_id}.png'
        if not src.exists():
            print(base_id, 'skipped: no clean sprite')
            continue
        shutil.copyfile(src, GEAR_DIR / f'{base_id}.png')
    flat = flat_auras()
    META.write_text(
        '// Written by art-src/gear_art/promote_items.py. Do not edit by hand.\n'
        '/** Auras whose art is not round (flat or tall rings): they pulse instead of spinning. */\n'
        'export const FLAT_AURA_IDS: ReadonlySet<string> = new Set([\n'
        + ''.join(f"  '{i}',\n" for i in flat)
        + ']);\n'
    )
    print(f'promoted {len(chosen)}; flat auras: {len(flat)}')


if __name__ == '__main__':
    main(sys.argv[1:])
