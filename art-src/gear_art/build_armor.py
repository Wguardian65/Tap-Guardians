#!/usr/bin/env python3
"""Turns ChatGPT armor paintings into painted Guardian bodies.

    python3 art-src/gear_art/build_armor.py <folder with armor-<baseId>.png and armor-<baseId>-attacks.png>

For each armor with both pictures: keys out the flat background, splits the 2x2 attack sheet,
packs body + four attack poses into public/assets/guardian/hd/guardian-<baseId>.webp + .json
(the same atlas layout as the other Guardian bodies), keeps a compressed original in
art-src/gear_art/originals/, and rewrites src/rendering/art/guardianArmorBodies.ts so the
game knows which armors have a painted body.

After adding a new armor body, add its weapon fist for each frame to grips.json and run grips.py
(a unit test fails until every painted body has grips).
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / 'art-src/hd_monsters'))
sys.path.insert(0, str(ROOT / 'art-src/hd_attack_sheets'))
from chroma_key import key  # noqa: E402
from pack import ATLAS_H, ATLAS_W, CELL, FRAME_H, NAMES, SLOTS, frame_entry, pack_pose  # noqa: E402

OUT = ROOT / 'public/assets/guardian/hd'
ORIGINALS = HERE / 'originals'
REGISTRY = ROOT / 'src/rendering/art/guardianArmorBodies.ts'


# Attack head size / standing head size in the source paintings, for sheets drawn at a different
# scale from the standing picture (measured by eye with a pixel ruler; default rule otherwise).
ATTACK_HEAD_RATIO = {'nave-plate': 0.58, 'night-petal-mail': 0.58, 'meteor-plate': 0.58, 'umbra-plate': 0.52, 'char-plate': 0.47}


def bg_mode(im: Image.Image) -> str:
    """'green', 'magenta', or 'other' (a plain grey or dark backdrop) from the corner colour."""
    r, g, b = im.convert('RGB').getpixel((3, 3))
    if g > 180 and r < 90 and b < 90:
        return 'green'
    if r > 180 and b > 180 and g < 90:
        return 'magenta'
    if min(r, g, b) > 200 and max(r, g, b) - min(r, g, b) < 14:
        return 'checker'  # white or a baked-in grey/white checkerboard
    return 'other'


def matte_checker(im: Image.Image) -> Image.Image:
    """Baked 'transparent' checkerboard (or plain white): pale, colourless pixels joined to the border go."""
    import numpy as np
    import cv2
    rgb = np.array(im.convert('RGB')).astype(np.int16)
    sat = rgb.max(-1) - rgb.min(-1)
    pale = ((rgb.min(-1) > 205) & (sat < 18)).astype(np.uint8)
    n, lab = cv2.connectedComponents(pale, connectivity=4)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist()) - {0}
    bg = np.isin(lab, list(edge))
    # Checkerboard also shows through enclosed gaps (inside a halo ring): drop any large pale patch.
    areas = np.bincount(lab.ravel())
    big = [i for i in range(1, n) if areas[i] > 1500]
    bg |= np.isin(lab, big)
    # Soften the rim a pixel so the cut does not look jagged.
    alpha = (~bg).astype(np.uint8) * 255
    alpha = cv2.GaussianBlur(cv2.erode(alpha, np.ones((2, 2), np.uint8)), (3, 3), 0)
    out = np.dstack([rgb.astype(np.uint8), alpha])
    res = Image.fromarray(out, 'RGBA')
    box = res.split()[-1].point(lambda v: 255 if v > 8 else 0).getbbox()
    return res.crop(box) if box else res


def keyed(im: Image.Image, tmp: Path) -> Image.Image:
    mode = bg_mode(im)
    if mode == 'checker':
        return matte_checker(im)
    if mode == 'other':
        # Not a chroma key: cut the backdrop the way gear art is cut (gradient-aware, soft rim).
        sys.path.insert(0, str(HERE))
        from clean_items import matte_solid
        return matte_solid(im)
    if mode == 'green':
        return key_green_unmix(im)
    im.convert('RGB').save(tmp)
    return key(str(tmp), mode)


def key_green_unmix(im: Image.Image) -> Image.Image:
    """Green-screen key that also un-mixes see-through glows.

    Alpha comes from how much greener a pixel is than its red and blue (the background's excess is
    1.0); the background's share is then subtracted from the colour, so a gold slash painted
    half-transparent over green comes back gold instead of lime.
    """
    import numpy as np
    rgb = np.array(im.convert('RGB')).astype(np.float32)
    h, w, _ = rgb.shape
    border = np.concatenate([rgb[:4].reshape(-1, 3), rgb[-4:].reshape(-1, 3),
                             rgb[:, :4].reshape(-1, 3), rgb[:, -4:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    bg_excess = bg[1] - max(bg[0], bg[2])
    excess = rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2])
    # Greenness by amount (bright glows over the screen) and by tint (darker green floor shadows
    # ChatGPT sometimes paints): whichever says "more background" wins.
    ratio = excess / np.maximum(rgb[..., 1], 1)
    bg_ratio = bg_excess / max(bg[1], 1)
    green = np.maximum(excess / bg_excess, np.where(rgb[..., 1] > 40, ratio / bg_ratio, 0))
    alpha = 1.0 - np.clip(green, 0, 1)
    alpha = np.clip((alpha - 0.04) / 0.96, 0, 1)  # floor the faint noise in the screen
    a = alpha[..., None]
    fg = np.where(a > 0.02, (rgb - (1 - a) * bg) / np.maximum(a, 0.02), rgb)
    fg = np.clip(fg, 0, 255)
    fg[..., 1] = np.minimum(fg[..., 1], np.maximum(fg[..., 0], fg[..., 2]) + 12)  # leftover cast
    out = Image.fromarray(np.dstack([fg, alpha * 255]).astype(np.uint8), 'RGBA')
    box = out.split()[-1].point(lambda v: 255 if v > 8 else 0).getbbox()
    return out.crop(box) if box else out


def despill_green(im: Image.Image) -> Image.Image:
    """Removes the green cast the key leaves in soft glows and edges (gold slashes turning lime).

    Green is capped at the larger of red and blue. Armor keyed on green is never green itself (green
    armor is painted on magenta), so this only touches spill.
    """
    import numpy as np
    a = np.array(im.convert('RGBA')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    a[..., 1] = np.minimum(g, np.maximum(r, b))
    return Image.fromarray(a.astype(np.uint8), 'RGBA')


def quadrants(sheet: Image.Image) -> list[Image.Image]:
    w, h = sheet.size
    mx, my = w // 2, h // 2
    return [sheet.crop(b) for b in ((0, 0, mx, my), (mx, 0, w, my), (0, my, mx, h), (mx, my, w, h))]


def largest_part(im: Image.Image) -> Image.Image:
    """Drop stray specks: keep the bounding box of everything near the biggest opaque region."""
    import numpy as np
    import cv2
    a = (np.array(im.split()[-1]) > 40).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(a, connectivity=8)
    if n <= 2:
        return im
    keep = np.zeros_like(a)
    big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    for i in range(1, n):
        if i == big or stats[i, cv2.CC_STAT_AREA] > stats[big, cv2.CC_STAT_AREA] * 0.01:
            keep[lab == i] = 1
    arr = np.array(im)
    arr[..., 3] = np.where(keep > 0, arr[..., 3], 0)
    out = Image.fromarray(arr)
    return out.crop(out.split()[-1].getbbox())


def place(im: Image.Image, scale: float, pad: int) -> Image.Image:
    """Pose at a given scale in a cell, feet on the same baseline as pack_pose."""
    nw, nh = max(1, round(im.width * scale)), max(1, round(im.height * scale))
    im = im.resize((nw, nh), Image.LANCZOS)
    cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    cell.paste(im, ((CELL - nw) // 2, pad + FRAME_H - nh), im)
    return cell


def build(base_id: str, stand: Path, attacks: Path) -> dict:
    tmp = HERE / '.tmp.png'
    body = largest_part(keyed(Image.open(stand), tmp))
    poses = [largest_part(keyed(q, tmp)) for q in quadrants(Image.open(attacks))]
    tmp.unlink(missing_ok=True)

    atlas = Image.new('RGBA', (ATLAS_W, ATLAS_H), (0, 0, 0, 0))
    frames = {}
    # One scale for all four attack poses, so a crouch stays shorter than a lunge instead of being
    # stretched to full height (the strongest constraint among the poses sets it).
    pad = 6
    common = min(min((CELL - pad * 2) / p.width, FRAME_H / p.height) for p in poses)
    # Match the standing figure: the most upright attack pose (feet planted wide) stands about 92% as
    # tall as the idle pose, so the Guardian does not swell when he swings.
    common = min(common, FRAME_H * 0.92 / max(p.height for p in poses))
    # Sheets whose four poses are all deep crouches break that rule; for those, match head size:
    # attack scale = standing scale x (standing head / attack head), measured in the source images.
    if base_id in ATTACK_HEAD_RATIO:
        body_scale = min((CELL - pad * 2) / body.width, FRAME_H / body.height)
        common = min(min((CELL - pad * 2) / p.width, FRAME_H / p.height) for p in poses)
        common = min(common, body_scale / ATTACK_HEAD_RATIO[base_id])
    cells = {'body': pack_pose(body)}
    for name, p in zip(NAMES, poses):
        cells[name] = place(p, common, pad)
    for name, im, (sx, sy) in [('body', body, (0, 0))] + list(zip(NAMES, poses, SLOTS)):
        cell = cells[name]
        atlas.paste(cell, (sx, sy), cell)
        bb = cell.split()[-1].getbbox() or (0, 0, CELL, CELL)
        frames[name] = frame_entry(sx + bb[0], sy + bb[1], bb[2] - bb[0], bb[3] - bb[1])

    name = f'guardian-{base_id}'
    atlas.save(OUT / f'{name}.webp', 'WEBP', quality=82, alpha_quality=95, method=4)
    (OUT / f'{name}.json').write_text(json.dumps({
        'frames': frames,
        'meta': {'image': f'{name}.webp', 'format': 'RGBA8888', 'size': {'w': ATLAS_W, 'h': ATLAS_H}, 'scale': '1'},
    }, indent=1) + '\n')

    ORIGINALS.mkdir(exist_ok=True)
    for src, suffix in ((stand, ''), (attacks, '-attacks')):
        if src.resolve().parent == ORIGINALS.resolve():
            continue  # rebuilding from the kept originals: do not re-encode them
        Image.open(src).convert('RGB').save(ORIGINALS / f'armor-{base_id}{suffix}.webp', 'WEBP', quality=90)
    print(base_id, 'packed')
    return frames['body']['frame']


def write_registry() -> None:
    bodies = {}
    for js in sorted(OUT.glob('guardian-*.json')):
        base_id = js.stem.removeprefix('guardian-')
        if (ORIGINALS / f'armor-{base_id}.webp').exists():
            bodies[base_id] = json.loads(js.read_text())['frames']['body']['frame']
    lines = [
        '// Written by art-src/gear_art/build_armor.py. Do not edit by hand.',
        '// Armor bases with a painted Guardian body: public/assets/guardian/hd/guardian-<baseId>.webp + .json.',
        '// Values are the body frame in each atlas (used by the canvas doll and portrait).',
        'export const PAINTED_ARMOR_BODIES: Record<string, { x: number; y: number; w: number; h: number }> = {',
    ]
    for base_id, f in bodies.items():
        lines.append(f"  '{base_id}': {{ x: {f['x']}, y: {f['y']}, w: {f['w']}, h: {f['h']} }},")
    lines.append('};')
    REGISTRY.write_text('\n'.join(lines) + '\n')
    print('registry:', ', '.join(bodies) or '(none)')


def main(src: Path) -> None:
    for stand in sorted(list(src.glob('armor-*.png')) + list(src.glob('armor-*.webp'))):
        m = re.fullmatch(r'armor-(.+?)', stand.stem)
        if stand.suffix == '.webp' and (src / f'{stand.stem}.png').exists():
            continue
        if not m or stand.stem.endswith('-attacks'):
            continue
        base_id = m.group(1)
        attacks = next((p for p in (src / f'armor-{base_id}-attacks.png', src / f'armor-{base_id}-attacks.webp')
                        if p.exists()), src / f'armor-{base_id}-attacks.png')
        if not attacks.exists():
            print(base_id, 'skipped: no attacks sheet')
            continue
        build(base_id, stand, attacks)
    write_registry()


if __name__ == '__main__':
    if len(sys.argv) == 2:
        main(Path(sys.argv[1]))
    else:
        write_registry()
