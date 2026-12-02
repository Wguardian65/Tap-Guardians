#!/usr/bin/env python3
"""Derive attack frames from each HD body atlas and repack the sheet.

Companions and monsters share the Guardian frame names (atk_windup / atk_strike /
atk_impact / atk_recover). Poses are warped from the idle painting so every HD
figure gets a readable strike cycle without a second AI pass.

Usage:
  python3 art-src/hd_attack_frames/build.py companions [id ...]
  python3 art-src/hd_attack_frames/build.py monsters [id ...]
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
COMP_DIR = ROOT / 'public/assets/companions/hd'
MON_DIR = ROOT / 'public/assets/monsters/hd'

POSE_ORDER = ('body', 'atk_windup', 'atk_strike', 'atk_impact', 'atk_recover')
PAD = 6


def load_body(atlas_json: Path) -> Image.Image:
    doc = json.loads(atlas_json.read_text())
    frames = doc['frames']
    body = frames.get('body') or next(iter(frames.values()))
    fr = body['frame']
    webp = atlas_json.with_suffix('.webp')
    png = atlas_json.with_suffix('.png')
    if webp.exists():
        sheet = Image.open(webp).convert('RGBA')
    elif png.exists():
        sheet = Image.open(png).convert('RGBA')
    else:
        raise FileNotFoundError(atlas_json)
    return sheet.crop((fr['x'], fr['y'], fr['x'] + fr['w'], fr['y'] + fr['h']))


def alpha_bbox(im: Image.Image) -> tuple[int, int, int, int]:
    return im.split()[-1].getbbox() or (0, 0, im.width, im.height)


def mesh_warp(im: Image.Image, *, lean: float, stretch: float, shear: float, squash: float) -> Image.Image:
    """Warp a figure standing on the bottom centre. Positive lean tips toward +x."""
    w, h = im.size
    pad_x = int(w * 0.35) + 8
    pad_y = int(h * 0.18) + 8
    canvas = Image.new('RGBA', (w + pad_x * 2, h + pad_y * 2), (0, 0, 0, 0))
    canvas.paste(im, (pad_x, pad_y), im)
    cw, ch = canvas.size
    out = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    px = canvas.load()
    op = out.load()
    for y in range(ch):
        ny = 1 - (y - pad_y) / max(1, h)
        if ny < -0.05 or ny > 1.25:
            continue
        ny_c = max(0.0, min(1.2, ny))
        ang = lean * ny_c
        ca, sa = math.cos(ang), math.sin(ang)
        scale_y = 1 + stretch * 0.35
        squash_y = max(0.35, 1 - squash * 0.55)
        for x in range(cw):
            rx = (x - cw / 2) / max(1, w)
            ry = ny_c / squash_y
            rx /= max(1e-4, 1 + squash * 0.25)
            rx -= shear * (ry ** 1.4)
            nx = rx * ca + (ry / scale_y) * sa
            nyy = -rx * sa + (ry / scale_y) * ca
            sx = int(cw / 2 + nx * w)
            sy = int(pad_y + (1 - nyy) * h)
            if 0 <= sx < cw and 0 <= sy < ch:
                op[x, y] = px[sx, sy]
    bbox = alpha_bbox(out)
    cropped = out.crop(bbox)
    return cropped.filter(ImageFilter.UnsharpMask(radius=1.2, percent=80, threshold=2))


def fit_height(im: Image.Image, height: int) -> Image.Image:
    """Scale poses to a target height so atlases stay under the publish size cap."""
    if im.height == height:
        return im
    w = max(1, round(im.width * (height / im.height)))
    return im.resize((w, height), Image.LANCZOS)


def poses_for(body: Image.Image, kind: str) -> dict[str, Image.Image]:
    sign = 1 if kind == 'companion' else -1
    # Monsters outnumber companions; keep their attack poses smaller than idle.
    pose_h = body.height if kind == 'companion' else max(256, int(body.height * 0.62))
    body_out = body if kind == 'companion' else fit_height(body, max(320, int(body.height * 0.72)))
    return {
        'body': body_out,
        'atk_windup': fit_height(mesh_warp(body, lean=-0.14 * sign, stretch=-0.06, shear=-0.08 * sign, squash=0.04), pose_h),
        'atk_strike': fit_height(mesh_warp(body, lean=0.18 * sign, stretch=0.04, shear=0.22 * sign, squash=-0.02), pose_h),
        'atk_impact': fit_height(mesh_warp(body, lean=0.1 * sign, stretch=-0.02, shear=0.12 * sign, squash=0.16), pose_h),
        'atk_recover': fit_height(mesh_warp(body, lean=0.04 * sign, stretch=0.01, shear=0.04 * sign, squash=0.02), pose_h),
    }


def pack(frames: dict[str, Image.Image], image_name: str) -> tuple[Image.Image, dict]:
    ordered = [(name, frames[name]) for name in POSE_ORDER]
    row0 = ordered[:3]
    row1 = ordered[3:]
    row0_h = max(im.height for _, im in row0) + PAD * 2
    row1_h = max(im.height for _, im in row1) + PAD * 2
    row0_w = sum(im.width for _, im in row0) + PAD * (len(row0) + 1)
    row1_w = sum(im.width for _, im in row1) + PAD * (len(row1) + 1)
    W = max(row0_w, row1_w)
    H = row0_h + row1_h
    sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    meta_frames: dict = {}
    x = PAD
    for name, im in row0:
        y = PAD + (row0_h - PAD * 2 - im.height) // 2
        sheet.paste(im, (x, y), im)
        meta_frames[name] = {
            'frame': {'x': x, 'y': y, 'w': im.width, 'h': im.height},
            'rotated': False,
            'trimmed': False,
            'spriteSourceSize': {'x': 0, 'y': 0, 'w': im.width, 'h': im.height},
            'sourceSize': {'w': im.width, 'h': im.height},
        }
        x += im.width + PAD
    x = PAD
    for name, im in row1:
        y = row0_h + PAD + (row1_h - PAD * 2 - im.height) // 2
        sheet.paste(im, (x, y), im)
        meta_frames[name] = {
            'frame': {'x': x, 'y': y, 'w': im.width, 'h': im.height},
            'rotated': False,
            'trimmed': False,
            'spriteSourceSize': {'x': 0, 'y': 0, 'w': im.width, 'h': im.height},
            'sourceSize': {'w': im.width, 'h': im.height},
        }
        x += im.width + PAD
    doc = {
        'frames': meta_frames,
        'meta': {'image': image_name, 'format': 'RGBA8888', 'size': {'w': W, 'h': H}, 'scale': '1'},
    }
    return sheet, doc


def process_dir(out_dir: Path, kind: str, ids: list[str] | None) -> None:
    jsons = sorted(out_dir.glob('*.json'))
    if ids:
        want = set(ids)
        jsons = [p for p in jsons if p.stem in want]
    for atlas in jsons:
        body = load_body(atlas)
        poses = poses_for(body, kind)
        webp_name = f'{atlas.stem}.webp'
        sheet, doc = pack(poses, webp_name)
        quality = 78 if kind == 'companion' else 58
        sheet.save(out_dir / webp_name, 'WEBP', quality=quality, alpha_quality=85, method=6)
        atlas.write_text(json.dumps(doc, indent=1) + '\n')
        print(atlas.stem, sheet.size, 'frames', list(doc['frames']))


def main() -> None:
    args = sys.argv[1:]
    if not args or args[0] not in ('companions', 'monsters'):
        print(__doc__)
        sys.exit(2)
    kind = 'companion' if args[0] == 'companions' else 'monster'
    out = COMP_DIR if args[0] == 'companions' else MON_DIR
    process_dir(out, kind, args[1:] or None)


if __name__ == '__main__':
    main()
