#!/usr/bin/env python3
"""Cuts equipment previews out of their backgrounds and fits them to the game's gear canvases.

    python3 art-src/gear_art/clean_items.py <unzipped equipment folder> [--review out.png]

Reads equipment-manifest.json in that folder, matches each item to the game's base id by slot and
name (the manifest builds some ids from display names), and writes accepted items to
art-src/gear_art/clean/<baseId>.png at GEAR_HD_SIZE for their slot:

- weapon 180x512: straightened upright, grip at the bottom, centred.
- helmet 256x256, armor 320x360: centred, bottom-aligned.
- aura 384x384, attack trail 128x128: light effects; alpha from brightness so glows stay soft.

Only painterly sheet crops are accepted. Pixel-art previews (checkerboard baked in) and poster crops
(scenery baked in, low resolution) are listed as rejected and must be regenerated.
Nothing in public/ is touched; promote_items.py copies approved sprites into the game.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
GEAR = json.loads((HERE / 'gear.json').read_text())
OUT = HERE / 'clean'

SIZE = {'weapon': (180, 512), 'helmet': (256, 256), 'armor': (320, 360), 'aura': (384, 384), 'attackEffect': (128, 128)}
SLOT = {'attack-trail': 'attackEffect'}
ACCEPT_SOURCES = {'sheet_crop'}
# Weapons whose source art points the blade down: flipped so the grip ends at the bottom.
TIP_DOWN: set[str] = {
    'greatsword', 'moon-saber', 'ember-brand', 'star-edge', 'coilbrand', 'brine-cutlass',
    'eclipse-brand', 'covenant-edge', 'cinder-edge',
    # Corrected Eternal / Absolute art (remaining-art patch).
    'petal-rapier', 'grave-sunblade', 'regalia-sceptre', 'rift-edge',
}
# Corrected art that still does not match its item: kept on current art.
PATCH_REJECT = {'twilight-mantle': 'depicts a cape; replaced by incoming/aura-twilight-mantle.png'}


def match_ids(manifest: dict) -> dict[str, dict]:
    by_name = {(b['slot'], b['name']): b for b in GEAR['bases']}
    out = {}
    for item in manifest['items']:
        base = by_name[(SLOT.get(item['slot'], item['slot']), item['name'])]
        out[item['id']] = base
    return out


def border_colour(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Background per pixel: a plane fitted to the border colour (some sheets fade dark to light).

    Border pixels far from the fit (the item touching the edge) are dropped and the fit repeated.
    """
    h, w = alpha.shape
    ring = np.zeros_like(alpha, dtype=bool)
    ring[:4, :] = ring[-4:, :] = True
    ring[:, :4] = ring[:, -4:] = True
    ring &= alpha > 200
    if ring.sum() < 50:
        return np.broadcast_to(np.median(rgb.reshape(-1, 3), axis=0), rgb.shape)
    ys, xs = np.nonzero(ring)
    pts = rgb[ring]
    keep = np.ones(len(pts), bool)
    design = np.column_stack([np.ones(len(xs)), xs / w, ys / h])
    for _ in range(3):
        coef, *_ = np.linalg.lstsq(design[keep], pts[keep], rcond=None)
        resid = np.sqrt(((design @ coef - pts) ** 2).sum(-1))
        keep = resid < max(8.0, np.percentile(resid[keep], 70) * 1.5)
    gy, gx = np.mgrid[0:h, 0:w]
    full = np.stack([np.ones_like(gx, dtype=np.float32), gx / w, gy / h], -1) @ coef
    return np.clip(full, 0, 255).astype(np.float32)


def matte_solid(im: Image.Image) -> Image.Image:
    """Object on a flat-ish dark background: background reachable from the edges goes, soft rim kept."""
    rgba = np.array(im.convert('RGBA')).astype(np.float32)
    rgb, a0 = rgba[..., :3], rgba[..., 3]
    bg = border_colour(rgb, a0)
    diff = np.sqrt(((rgb - bg) ** 2).sum(-1))
    near = ((diff < 22) | (a0 < 10)).astype(np.uint8)
    # Background = near-bg pixels connected to the border.
    n, lab = cv2.connectedComponents(near, connectivity=4)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist()) - {0}
    bgmask = np.isin(lab, list(edge)) & (near > 0)
    core = (~bgmask).astype(np.uint8)
    core = cv2.morphologyEx(core, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    # Soft alpha from colour distance, used only in a band around the core (glows, anti-aliased rims).
    soft = np.clip((diff - 10) / 50, 0, 1)
    band = cv2.dilate(core, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))) > 0
    alpha = np.where(core > 0, 1.0, np.where(band, soft, 0.0))
    alpha = np.minimum(alpha, a0 / 255)
    return unmix(rgb, alpha, bg)


def matte_glow(im: Image.Image) -> Image.Image:
    """Light effect on a dark background: alpha from brightness above the background."""
    rgba = np.array(im.convert('RGBA')).astype(np.float32)
    rgb, a0 = rgba[..., :3], rgba[..., 3]
    bg = border_colour(rgb, a0)
    lift = np.clip((rgb - bg) / np.maximum(255 - bg, 1), 0, 1).max(-1)
    # Grey smoke on a grey background: also count lightness above the background.
    lift = np.maximum(lift, np.clip((rgb.mean(-1) - bg.mean(-1)) / 120, 0, 1))
    alpha = np.clip((lift - 0.04) / 0.5, 0, 1) ** 0.85
    alpha = np.minimum(alpha, a0 / 255)
    return unmix(rgb, alpha, bg)


def unmix(rgb: np.ndarray, alpha: np.ndarray, bg: np.ndarray) -> Image.Image:
    a = np.clip(alpha, 0, 1)[..., None]
    col = np.where(a > 0.02, (rgb - (1 - a) * bg) / np.maximum(a, 0.02), rgb)
    out = np.dstack([np.clip(col, 0, 255), a[..., 0] * 255]).astype(np.uint8)
    im = Image.fromarray(out, 'RGBA')
    box = im.split()[-1].point(lambda v: 255 if v > 8 else 0).getbbox()
    return im.crop(box) if box else im


def largest(im: Image.Image, keep_ratio: float = 0.05) -> Image.Image:
    """Drops specks and neighbouring pieces that leaked into the crop."""
    arr = np.array(im)
    m = (arr[..., 3] > 60).astype(np.uint8)
    n, lab, stats, _ = cv2.connectedComponentsWithStats(cv2.dilate(m, np.ones((9, 9), np.uint8)), connectivity=8)
    if n <= 2:
        return im
    big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    keep = np.zeros(m.shape, bool)
    for i in range(1, n):
        if i == big or stats[i, cv2.CC_STAT_AREA] >= stats[big, cv2.CC_STAT_AREA] * keep_ratio:
            keep |= lab == i
    arr[..., 3] = np.where(keep, arr[..., 3], 0)
    out = Image.fromarray(arr)
    box = out.split()[-1].getbbox()
    return out.crop(box) if box else out


def upright(im: Image.Image, base_id: str) -> Image.Image:
    a = np.array(im)[..., 3]
    ys, xs = np.nonzero(a > 128)
    if len(xs) > 50:
        cov = np.cov(np.vstack([xs - xs.mean(), ys - ys.mean()]))
        vals, vecs = np.linalg.eigh(cov)
        vx, vy = vecs[:, np.argmax(vals)]
        tilt = np.degrees(np.arctan2(vx, vy))  # 0 when the long axis is vertical
        if tilt > 90:
            tilt -= 180
        if tilt < -90:
            tilt += 180
        if abs(tilt) > 2:
            im = im.rotate(-tilt, resample=Image.BICUBIC, expand=True)
    if base_id in TIP_DOWN:
        im = im.rotate(180)
    box = im.split()[-1].getbbox()
    return im.crop(box) if box else im


def fit(im: Image.Image, size: tuple[int, int], anchor: str, pad: int = 6) -> Image.Image:
    w, h = size
    s = min((w - pad * 2) / im.width, (h - pad * 2) / im.height)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    canvas = Image.new('RGBA', size, (0, 0, 0, 0))
    x = (w - im.width) // 2
    y = h - pad - im.height if anchor == 'bottom' else (h - im.height) // 2
    canvas.alpha_composite(im, (x, y))
    return canvas


def save_small(im: Image.Image, path: Path) -> None:
    """256-colour PNG with alpha, like the rest of the shipped gear art (keeps the publish size down)."""
    im.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(path, optimize=True)


def process(item: dict, base: dict, root: Path) -> Image.Image:
    asset = next(a for a in item['assets'] if a['variant'] in ('icon_preview', 'effect_preview'))
    im = Image.open(root / asset['path'])
    slot = base['slot']
    if slot in ('aura', 'attackEffect'):
        cut = largest(matte_glow(im), keep_ratio=0.0005)
        return fit(cut, SIZE[slot], 'centre', pad=4)
    cut = largest(matte_solid(im))
    if slot == 'weapon':
        cut = upright(cut, base['id'])
        return fit(cut, SIZE[slot], 'bottom')
    return fit(cut, SIZE[slot], 'centre')


def main(root: Path, review: Path | None) -> None:
    manifest = json.loads((root / 'equipment-manifest.json').read_text())
    ids = match_ids(manifest)
    OUT.mkdir(exist_ok=True)
    report = {'accepted': [], 'rejected': []}
    tiles = []
    for item in manifest['items']:
        base = ids[item['id']]
        asset = next(a for a in item['assets'] if a['variant'] in ('icon_preview', 'effect_preview'))
        if asset.get('source_type') not in ACCEPT_SOURCES:
            report['rejected'].append({'id': base['id'], 'name': base['name'], 'tier': item['tier'],
                                       'why': asset.get('source_type'), 'notes': asset.get('notes')})
            continue
        sprite = process(item, base, root)
        save_small(sprite, OUT / f"{base['id']}.png")
        report['accepted'].append({'id': base['id'], 'name': base['name'], 'slot': base['slot'], 'tier': item['tier']})
        tiles.append((base, sprite))
    (HERE / 'clean_report.json').write_text(json.dumps(report, indent=1) + '\n')
    print(f"accepted {len(report['accepted'])}, rejected {len(report['rejected'])}")
    if review:
        cols, cw, ch = 10, 200, 280
        rows = (len(tiles) + cols - 1) // cols
        sheet = Image.new('RGBA', (cols * cw, rows * ch), (0, 0, 0, 0))
        for k, (base, sp) in enumerate(tiles):
            x, y = (k % cols) * cw, (k // cols) * ch
            tile = Image.new('RGBA', (cw, ch), ((70, 60, 90, 255) if k % 2 else (95, 110, 95, 255)))
            t = sp.copy()
            t.thumbnail((cw - 10, ch - 10))
            tile.alpha_composite(t, ((cw - t.width) // 2, (ch - t.height) // 2))
            sheet.alpha_composite(tile, (x, y))
        sheet.convert('RGB').save(review)


def main_patch(root: Path, review: Path | None) -> None:
    """Already-transparent corrected art (remaining-art-manifest.json): no matting, just tidy and fit."""
    manifest = json.loads((root / 'remaining-art-manifest.json').read_text())
    by_name = {(b['slot'], b['name']): b for b in GEAR['bases']}
    report = json.loads((HERE / 'clean_report.json').read_text())
    accepted = {a['id'] for a in report['accepted']}
    tiles = []
    for item in manifest['items']:
        if item['source'] != 'corrected artwork':
            continue  # the other 76 are already cleaned from the full-size sheets
        base = by_name[(SLOT.get(item['slot'], item['slot']), item['name'])]
        if base['id'] in PATCH_REJECT:
            print(base['id'], 'kept on current art:', PATCH_REJECT[base['id']])
            continue
        im = Image.open(root / item['path']).convert('RGBA')
        slot = base['slot']
        if slot in ('aura', 'attackEffect'):
            sprite = fit(largest(im, keep_ratio=0.0005), SIZE[slot], 'centre', pad=4)
        elif slot == 'weapon':
            sprite = fit(upright(largest(im), base['id']), SIZE[slot], 'bottom')
        else:
            sprite = fit(largest(im), SIZE[slot], 'centre')
        save_small(sprite, OUT / f"{base['id']}.png")
        tiles.append((base, sprite))
        if base['id'] not in accepted:
            report['accepted'].append({'id': base['id'], 'name': base['name'], 'slot': slot, 'tier': item['tier'],
                                       'source': 'corrected artwork'})
            accepted.add(base['id'])
        report['rejected'] = [r for r in report['rejected'] if r['id'] != base['id']]
    for rid, why in PATCH_REJECT.items():
        for r in report['rejected']:
            if r['id'] == rid:
                r['why'], r['notes'] = 'wrong_subject', why
    (HERE / 'clean_report.json').write_text(json.dumps(report, indent=1) + '\n')
    print(f"patch: {len(tiles)} sprites; now accepted {len(report['accepted'])}, rejected {len(report['rejected'])}")
    if review:
        cols, cw, ch = 10, 200, 280
        rows = (len(tiles) + cols - 1) // cols
        sheet = Image.new('RGBA', (cols * cw, rows * ch), (0, 0, 0, 0))
        for k, (base, sp) in enumerate(tiles):
            x, y = (k % cols) * cw, (k // cols) * ch
            tile = Image.new('RGBA', (cw, ch), ((70, 60, 90, 255) if k % 2 else (95, 110, 95, 255)))
            t = sp.copy()
            t.thumbnail((cw - 10, ch - 10))
            tile.alpha_composite(t, ((cw - t.width) // 2, (ch - t.height) // 2))
            sheet.alpha_composite(tile, (x, y))
        sheet.convert('RGB').save(review)


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == '--patch':
        a = sys.argv[2:]
        main_patch(Path(a[0]), Path(a[a.index('--review') + 1]) if '--review' in a else None)
        sys.exit(0)
    args = sys.argv[1:]
    rv = Path(args[args.index('--review') + 1]) if '--review' in args else None
    main(Path(args[0]), rv)
