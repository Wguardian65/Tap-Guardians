#!/usr/bin/env python3
"""Turns a Guardian sprite sheet (five poses in one row on green) into a game-ready Guardian body.

    python3 art-src/guardians/build_guardian.py [name ...]

Reads art-src/guardians/incoming/<name>.png (or a folder <name>/ with 1-idle.png ... 5-recover.png),
keys out the green, splits the five poses, scales them all by ONE factor so the standing pose is the
game's full height (keeping the sheet's own proportions between poses), and writes
public/assets/guardian/hd/guardian-<name>.webp + .json in the same atlas layout as every other
Guardian body (body, atk_windup, atk_strike, atk_impact, atk_recover). A compressed copy of the
source goes to art-src/guardians/originals/. With no names, builds every sheet in incoming/.

The weapon is part of the painting, so these bodies need no grips.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / 'art-src/gear_art'))
sys.path.insert(0, str(ROOT / 'art-src/hd_attack_sheets'))
from build_armor import key_green_unmix, largest_part  # noqa: E402
from pack import ATLAS_H, ATLAS_W, CELL, FRAME_H, NAMES, SLOTS, frame_entry  # noqa: E402

INCOMING = HERE / 'incoming'
ORIGINALS = HERE / 'originals'
OUT = ROOT / 'public/assets/guardian/hd'
POSES = ('body',) + NAMES
PAD = 6


def split_row(sheet: Image.Image, count: int = 5) -> list[Image.Image]:
    """Splits a row of poses by shape, not by straight cuts.

    Effects (a slash streak, an energy burst, ground mist, a flying cape) often reach into or touch the
    next pose; a vertical cut would hand them to the wrong frame. The figures are found by shrinking the
    shapes until the thin bridges between them break and five big bodies remain. Every pixel of a shape
    that holds a body goes to the nearest body; loose pieces (a spear tip, a detached burst) go to the pose
    on their left, since every Guardian attacks to the right.
    """
    import cv2
    arr = np.array(sheet)
    # Faint noise left in the screen (gradients, compression) would join every pose to the image's edges.
    arr[..., 3] = np.where(arr[..., 3] < 24, 0, arr[..., 3])
    solid = (arr[..., 3] > 40).astype(np.uint8)

    seeds = None
    for r in range(0, 16):
        mask = solid if r == 0 else cv2.erode(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
        n, lab, stats, cent = cv2.connectedComponentsWithStats(mask, connectivity=8)
        if n - 1 < count:
            continue
        order = sorted(range(1, n), key=lambda i: -stats[i, cv2.CC_STAT_AREA])
        if stats[order[count - 1], cv2.CC_STAT_AREA] >= stats[order[0], cv2.CC_STAT_AREA] * 0.25:
            top = sorted(order[:count], key=lambda i: cent[i][0])
            seeds = np.zeros(solid.shape, np.int32)
            for k, i in enumerate(top):
                seeds[lab == i] = k + 1
            break
    strips = seeds is None
    if strips:
        # Effects fuse several poses into one shape. Seed each body with a strip down its thickest columns
        # instead, found near where each pose is expected.
        r = 4
        core = cv2.erode(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
        col = np.convolve(core.sum(axis=0).astype(np.float32), np.ones(31) / 31, mode='same')
        w = sheet.width
        seeds = np.zeros(solid.shape, np.int32)
        for k in range(count):
            lo, hi = int(w * k / count), int(w * (k + 1) / count)
            c = lo + int(np.argmax(col[lo:hi]))
            seeds[:, max(0, c - 18):c + 18][core[:, max(0, c - 18):c + 18] > 0] = k + 1

    # Grow each body back to its full outline (undoing the shrink) and settle overlaps by nearest body.
    # Every Guardian attacks to the right, so a body reaches further to its right (a slash, a burst): a pixel
    # right of a body counts as a little closer to it.
    ys, xs = np.where(seeds > 0)
    centre = [float(xs[seeds[ys, xs] == k + 1].mean()) for k in range(count)]
    xgrid = np.arange(solid.shape[1])[None, :]
    dists = []
    for k in range(count):
        d = cv2.distanceTransform((seeds != k + 1).astype(np.uint8), cv2.DIST_L2, 5)
        if strips:
            d = d + np.where(xgrid > centre[k], -70, 45)
        dists.append(d)
    nearest = np.argmin(np.stack(dists), axis=0).astype(np.int32)
    if strips:
        poses = []
        for k in range(count):
            part = arr.copy()
            keep = ((nearest == k) & (solid > 0)).astype(np.uint8)
            # Crumbs of a neighbour's effect that landed on this side: drop small pieces far from the body.
            n2, l2, st2, _ = cv2.connectedComponentsWithStats(keep, connectivity=8)
            big = max(st2[1:, cv2.CC_STAT_AREA]) if n2 > 1 else 0
            body = (l2 == 1 + int(np.argmax(st2[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
            near_body = cv2.dilate(body, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))) > 0
            for i in range(1, n2):
                if st2[i, cv2.CC_STAT_AREA] < big * 0.05 and not near_body[l2 == i].any():
                    keep[l2 == i] = 0
            region = cv2.dilate(keep, np.ones((5, 5), np.uint8)) > 0
            part[..., 3] = np.where((nearest == k) & region, part[..., 3], 0)
            im = Image.fromarray(part, 'RGBA')
            poses.append(im.crop(im.split()[-1].point(lambda v: 255 if v > 40 else 0).getbbox()))
        return poses
    grown = (seeds > 0).astype(np.uint8)
    if r > 0:
        grown = cv2.dilate(grown, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 3, 2 * r + 3)))
    owner = np.where((grown > 0) & (solid > 0), nearest, -1)

    # What is left are thin parts (a spear, a staff, a trailing streak) and loose pieces. A thin part
    # belongs to the body it shares the longest border with: a spear runs along its owner's hand and
    # cape, and only grazes the next pose's boot.
    body_x = centre
    spacing = sheet.width / count
    rest = ((solid > 0) & (owner < 0)).astype(np.uint8)
    n, lab, stats, cent = cv2.connectedComponentsWithStats(rest, connectivity=8)
    ring = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    for i in range(1, n):
        piece = lab == i
        x0, y0, w0, h0 = stats[i, :4]
        sl = (slice(max(0, y0 - 3), y0 + h0 + 3), slice(max(0, x0 - 3), x0 + w0 + 3))
        edge = cv2.dilate(piece[sl].astype(np.uint8), ring) > 0
        touch = owner[sl][edge & ~piece[sl]]
        touch = touch[touch >= 0]
        if touch.size:
            owner[piece] = int(np.bincount(touch, minlength=count).argmax())
            continue
        # A loose piece goes to the pose on its left, since every Guardian attacks to the right.
        cx = cent[i][0]
        left = [k for k in range(count) if body_x[k] <= cx]
        if left and cx - body_x[left[-1]] < spacing * 1.1:
            owner[piece] = left[-1]
        else:
            owner[piece] = int(nearest[piece][0])
    poses = []
    for k in range(count):
        part = arr.copy()
        part[..., 3] = np.where(owner == k, part[..., 3], 0)
        im = Image.fromarray(part, 'RGBA')
        poses.append(im.crop(im.split()[-1].point(lambda v: 255 if v > 40 else 0).getbbox()))
    return poses


def drop_crumbs(im: Image.Image) -> Image.Image:
    """Removes small pieces lying away from the figure (bits of a neighbouring pose cut off at the edge)."""
    import cv2
    arr = np.array(im)
    solid = (arr[..., 3] > 40).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid, connectivity=8)
    if n <= 2:
        return im
    main = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    big = st[main, cv2.CC_STAT_AREA]
    near = cv2.dilate((lab == main).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))) > 0
    gone = np.zeros(solid.shape, bool)
    for i in range(1, n):
        if i != main and st[i, cv2.CC_STAT_AREA] < big * 0.03 and not near[lab == i].any():
            gone |= lab == i
    gone = cv2.dilate(gone.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    arr[..., 3] = np.where(gone, 0, arr[..., 3])
    out = Image.fromarray(arr, 'RGBA')
    return out.crop(out.split()[-1].point(lambda v: 255 if v > 40 else 0).getbbox())


def split_columns(sheet: Image.Image, count: int = 5) -> list[Image.Image]:
    """Fallback when poses touch: cut at the emptiest columns near each expected boundary."""
    a = np.array(sheet.split()[-1]).astype(np.float32) / 255
    col = a.sum(axis=0)
    w = sheet.width
    cuts = [0]
    for i in range(1, count):
        target = w * i / count
        lo, hi = int(target - w * 0.08), int(target + w * 0.08)
        cuts.append(lo + int(np.argmin(col[lo:hi])))
    cuts.append(w)
    return [sheet.crop((cuts[i], 0, cuts[i + 1], sheet.height)) for i in range(count)]


def load_poses(name: str) -> list[Image.Image]:
    folder = INCOMING / name
    if folder.is_dir():
        files = sorted(folder.glob('*.png')) + sorted(folder.glob('*.webp'))
        if len(files) < 5:
            raise SystemExit(f'{name}: expected five pose images in {folder}')
        return [largest_part(key_green_unmix(Image.open(f))) for f in files[:5]]
    src = INCOMING / f'{name}.png'
    if not src.exists():
        src = INCOMING / f'{name}.webp'
    cuts = INCOMING / f'{name}.cuts.json'
    if cuts.exists():
        # Hand-drawn outlines, one per pose in sheet pixels, for sheets whose effects tangle the poses
        # together too much to split by shape.
        from PIL import ImageDraw
        raw = Image.open(src).convert('RGB')
        poses = []
        for poly in json.loads(cuts.read_text()):
            if poly is None:
                # No clean outline possible for this pose: reuse the standing pose.
                poses.append(poses[0])
                continue
            mask = Image.new('L', raw.size, 0)
            ImageDraw.Draw(mask).polygon([tuple(pt) for pt in poly], fill=255)
            only = Image.composite(raw, Image.new('RGB', raw.size, (0, 255, 0)), mask)
            poses.append(drop_crumbs(key_green_unmix(only)))
        return poses
    # Keyed and trimmed to the poses; the five still sit side by side across the width.
    sheet = key_green_unmix(Image.open(src))
    return split_row(sheet)


def build(name: str) -> None:
    poses = load_poses(name)
    idle = poses[0]
    # The recover pose stands back up next to the edge of the image, where the impact pose's burst often
    # runs into it. When it came out tangled (much wider than standing), reuse the standing pose: they are
    # nearly the same picture and recover only shows for a moment.
    if poses[4].width > idle.width * 1.3:
        poses[4] = idle
        print(f'{name}: recover tangled with the impact effect; using the standing pose')
    # One scale for the whole sheet: the standing pose fills the frame height; nothing may overflow its cell.
    scale = FRAME_H / idle.height
    scale = min(scale, min((CELL - PAD * 2) / p.width for p in poses), min(FRAME_H / p.height for p in poses))
    atlas = Image.new('RGBA', (ATLAS_W, ATLAS_H), (0, 0, 0, 0))
    frames = {}
    for pose, im, (sx, sy) in zip(POSES, poses, ((0, 0),) + SLOTS):
        nw, nh = max(1, round(im.width * scale)), max(1, round(im.height * scale))
        im = im.resize((nw, nh), Image.LANCZOS)
        cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
        cell.paste(im, ((CELL - nw) // 2, PAD + FRAME_H - nh), im)  # feet on the shared baseline
        atlas.paste(cell, (sx, sy), cell)
        bb = cell.split()[-1].getbbox() or (0, 0, CELL, CELL)
        frames[pose] = frame_entry(sx + bb[0], sy + bb[1], bb[2] - bb[0], bb[3] - bb[1])
    stem = f'guardian-{name}'
    atlas.save(OUT / f'{stem}.webp', 'WEBP', quality=84, alpha_quality=95, method=4)
    (OUT / f'{stem}.json').write_text(json.dumps({
        'frames': frames,
        'meta': {'image': f'{stem}.webp', 'format': 'RGBA8888', 'size': {'w': ATLAS_W, 'h': ATLAS_H}, 'scale': '1'},
    }, indent=1) + '\n')
    ORIGINALS.mkdir(exist_ok=True)
    src = INCOMING / f'{name}.png'
    if src.exists():
        Image.open(src).convert('RGB').save(ORIGINALS / f'{name}.webp', 'WEBP', quality=90)
    print(f'{name}: packed at x{scale:.2f}; body frame', frames['body']['frame'])


REGISTRY = ROOT / 'src' / 'rendering' / 'art' / 'guardianSkinBodies.ts'


def write_registry() -> None:
    """Lists every Guardian built here with its standing frame, for the canvas doll and portraits.

    Keeps the Guardians already listed: their source sheets may no longer be in incoming/ (they are not kept in the
    repository), and dropping them sends their portraits and dolls to the wrong frame.
    """
    import re
    kept = set(re.findall(r"^  '([a-z-]+)':", REGISTRY.read_text(), re.M)) if REGISTRY.exists() else set()
    names = sorted(kept | {p.stem for p in INCOMING.glob('*.png')} | {p.name for p in INCOMING.iterdir() if p.is_dir()})
    lines = [
        '// Written by art-src/guardians/build_guardian.py. Do not edit by hand.',
        '// Guardian bodies built from art-src/guardians/incoming: public/assets/guardian/hd/guardian-<id>.webp + .json.',
        '// Values are the standing (body) frame in each atlas (used by the canvas doll and portraits).',
        'export const GUARDIAN_SKIN_BODIES: Record<string, { x: number; y: number; w: number; h: number }> = {',
    ]
    for n in names:
        meta = OUT / f'guardian-{n}.json'
        if not meta.exists():
            continue
        f = json.loads(meta.read_text())['frames']['body']['frame']
        lines.append(f"  '{n}': {{ x: {f['x']}, y: {f['y']}, w: {f['w']}, h: {f['h']} }},")
    lines.append('};')
    REGISTRY.write_text('\n'.join(lines) + '\n')


def main(names: list[str]) -> None:
    if not names:
        names = sorted({p.stem for p in INCOMING.glob('*.png')} | {p.name for p in INCOMING.iterdir() if p.is_dir()})
    for n in names:
        build(n)
    write_registry()


if __name__ == '__main__':
    main(sys.argv[1:])
