#!/usr/bin/env python3
"""Cuts the 6-piece ChatGPT sheets from BATCHES.md into one image per piece.

    python3 art-src/gear_art/slice_sheets.py <folder with sheet-*.png> <output folder>

Pieces are read row by row, left to right, in the order BATCHES.md lists them, and saved as
<prefix>-<baseId>.png (still on their flat background; keying happens in the build step).
Each cell is trimmed to its content so a piece that drifts off-centre is still cut whole.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageChops

HERE = Path(__file__).resolve().parent
GRID = {'weapon': (6, 1), 'helmet': (3, 2), 'aura': (3, 2), 'trail': (3, 2)}
SLOT_OF = {'weapon': 'weapon', 'helmet': 'helmet', 'aura': 'aura', 'trail': 'attackEffect'}
PER_SHEET = 6


def sheet_order() -> dict[tuple[str, int], list[str]]:
    """(prefix, sheet number) -> base ids, rebuilt exactly as make_prompts.py lists them."""
    sys.path.insert(0, str(HERE))
    import make_prompts as mp  # noqa: E402  (re-running it also refreshes the .md files)
    order = {}
    for prefix, slot in SLOT_OF.items():
        items = [p[2]['id'] for p in mp.pieces if p[0] == slot]
        for i in range(0, len(items), PER_SHEET):
            order[(prefix, i // PER_SHEET + 1)] = items[i:i + PER_SHEET]
    return order


def trim(cell: Image.Image, pad: int = 12) -> Image.Image:
    bg = Image.new('RGB', cell.size, cell.getpixel((2, 2)))
    diff = ImageChops.difference(cell.convert('RGB'), bg).convert('L').point(lambda v: 255 if v > 40 else 0)
    box = diff.getbbox()
    if not box:
        return cell
    x0, y0, x1, y1 = box
    return cell.crop((max(0, x0 - pad), max(0, y0 - pad), min(cell.width, x1 + pad), min(cell.height, y1 + pad)))


def main(src: Path, dst: Path) -> None:
    dst.mkdir(parents=True, exist_ok=True)
    order = sheet_order()
    for path in sorted(src.glob('sheet-*.png')):
        m = re.match(r'sheet-(weapon|helmet|aura|trail)-(\d+)', path.stem)
        if not m:
            continue
        prefix, num = m.group(1), int(m.group(2))
        ids = order.get((prefix, num), [])
        cols, rows = GRID[prefix]
        im = Image.open(path).convert('RGB')
        cw, ch = im.width / cols, im.height / rows
        for k, base_id in enumerate(ids):
            c, r = k % cols, k // cols
            cell = im.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
            trim(cell).save(dst / f'{prefix}-{base_id}.png')
            print(path.name, k + 1, '->', f'{prefix}-{base_id}.png')


if __name__ == '__main__':
    main(Path(sys.argv[1]), Path(sys.argv[2]))
