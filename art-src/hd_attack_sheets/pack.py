#!/usr/bin/env python3
"""Pack a 2×2 painted attack contact sheet into an HD atlas next to an idle `body` frame.

Matches the Guardian attack-sheet pipeline: knock near-black to alpha, split into
atk_windup / atk_strike / atk_impact / atk_recover, shelf-pack into a 1536×1024 atlas.

Usage:
  python3 art-src/hd_attack_sheets/pack.py companions <id> <sheet.jpg>
  python3 art-src/hd_attack_sheets/pack.py monsters <id> <sheet.jpg>
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DIRS = {
    'companions': ROOT / 'public/assets/companions/hd',
    'monsters': ROOT / 'public/assets/monsters/hd',
}

NAMES = ('atk_windup', 'atk_strike', 'atk_impact', 'atk_recover')
CELL = 512
FRAME_H = 500
PAD = 6
ATLAS_W, ATLAS_H = 1536, 1024
# Slot origins for the four attack poses (body occupies 0,0).
SLOTS = ((512, 0), (1024, 0), (0, 512), (512, 512))


def knock_black(im: Image.Image, thr: int = 12) -> Image.Image:
    """Flood near-black edge pixels to transparent (sheet backgrounds are pure black)."""
    im = im.convert('RGBA')
    px = im.load()
    w, h = im.size
    seen = [[False] * h for _ in range(w)]
    stack = []
    for x in range(w):
        stack.append((x, 0))
        stack.append((x, h - 1))
    for y in range(h):
        stack.append((0, y))
        stack.append((w - 1, y))
    while stack:
        x, y = stack.pop()
        if x < 0 or y < 0 or x >= w or y >= h or seen[x][y]:
            continue
        r, g, b, a = px[x, y]
        if a == 0 or (r <= thr and g <= thr and b <= thr):
            seen[x][y] = True
            px[x, y] = (0, 0, 0, 0)
            stack.extend(((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)))
        else:
            seen[x][y] = True
    return im


def split_2x2(sheet: Image.Image) -> list[Image.Image]:
    bbox = sheet.split()[-1].getbbox() or (0, 0, sheet.width, sheet.height)
    crop = sheet.crop(bbox)
    w, h = crop.size
    gutter = 4
    mid_x, mid_y = w // 2, h // 2
    quads = [
        (0, 0, mid_x - gutter, mid_y - gutter),
        (mid_x + gutter, 0, w, mid_y - gutter),
        (0, mid_y + gutter, mid_x - gutter, h),
        (mid_x + gutter, mid_y + gutter, w, h),
    ]
    return [crop.crop(q) for q in quads]


def pack_pose(im: Image.Image) -> Image.Image:
    """Trim and fit into a 512×500 content band with feet on the bottom."""
    bbox = im.split()[-1].getbbox()
    if not bbox:
        return Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    im = im.crop(bbox)
    scale = min((CELL - PAD * 2) / im.width, FRAME_H / im.height)
    nw, nh = max(1, round(im.width * scale)), max(1, round(im.height * scale))
    im = im.resize((nw, nh), Image.LANCZOS)
    cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    x = (CELL - nw) // 2
    y = PAD + FRAME_H - nh
    cell.paste(im, (x, y), im)
    return cell


def load_body(atlas_json: Path) -> Image.Image:
    doc = json.loads(atlas_json.read_text())
    fr = doc['frames']['body']['frame']
    webp = atlas_json.with_suffix('.webp')
    png = atlas_json.with_suffix('.png')
    sheet = Image.open(webp if webp.exists() else png).convert('RGBA')
    return sheet.crop((fr['x'], fr['y'], fr['x'] + fr['w'], fr['y'] + fr['h']))


def frame_entry(x: int, y: int, w: int, h: int) -> dict:
    return {
        'frame': {'x': x, 'y': y, 'w': w, 'h': h},
        'rotated': False,
        'trimmed': False,
        'spriteSourceSize': {'x': 0, 'y': 0, 'w': w, 'h': h},
        'sourceSize': {'w': w, 'h': h},
    }


def pack(kind: str, entity_id: str, sheet_path: Path) -> None:
    out_dir = DIRS[kind]
    atlas_json = out_dir / f'{entity_id}.json'
    body = load_body(atlas_json)
    sheet = knock_black(Image.open(sheet_path))
    poses = [pack_pose(p) for p in split_2x2(sheet)]

    atlas = Image.new('RGBA', (ATLAS_W, ATLAS_H), (0, 0, 0, 0))
    # Idle body in the first cell, feet-aligned like attack poses.
    body_pose = pack_pose(body)
    atlas.paste(body_pose, (0, 0), body_pose)
    frames = {'body': frame_entry(0, 0, CELL, CELL)}
    # Trim body entry to content for tighter draw (optional): keep full cell for consistent origin.
    bb = body_pose.split()[-1].getbbox()
    if bb:
        frames['body'] = frame_entry(bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1])
        # Re-paste trimmed? Keep cell paste; frame rect points at content inside cell 0.
        # Actually body was pasted at 0,0 as full cell — adjust frame to bbox within cell.
        frames['body'] = frame_entry(bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1])

    for name, pose, (sx, sy) in zip(NAMES, poses, SLOTS):
        atlas.paste(pose, (sx, sy), pose)
        pb = pose.split()[-1].getbbox() or (PAD, PAD, CELL - PAD, CELL - PAD)
        frames[name] = frame_entry(sx + pb[0], sy + pb[1], pb[2] - pb[0], pb[3] - pb[1])

    webp_name = f'{entity_id}.webp'
    atlas.save(out_dir / webp_name, 'WEBP', quality=82, alpha_quality=95, method=4)
    doc = {
        'frames': frames,
        'meta': {'image': webp_name, 'format': 'RGBA8888', 'size': {'w': ATLAS_W, 'h': ATLAS_H}, 'scale': '1'},
    }
    atlas_json.write_text(json.dumps(doc, indent=1) + '\n')
    print(entity_id, 'packed', ATLAS_W, ATLAS_H, list(frames))


def main() -> None:
    if len(sys.argv) != 4 or sys.argv[1] not in DIRS:
        print(__doc__)
        sys.exit(2)
    pack(sys.argv[1], sys.argv[2], Path(sys.argv[3]))


if __name__ == '__main__':
    main()
