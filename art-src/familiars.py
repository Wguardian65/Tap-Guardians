#!/usr/bin/env python3
"""Builds the painted familiars: cuts parts out of each supplied sheet and assembles them into animated rigs.

Each familiar has a spec in art-src/familiar_specs/<name>.py with

  ID      familiar id (matches src/content/familiars.ts)
  PARTS   part name -> dict(box=(x0, y0, x1, y1) in sheet pixels, plus optional keying options)
  layout(Layout)   returns (L, doc): the rest-pose rig, built with the helpers in layout_core.py

The sheet (art-src/familiar-sheets/<id>.png) is a cream page with labelled parts. Every part is cut with its own
crop box: the page is removed by flood-filling from the box edge, so pale robes and highlights inside a part survive.
Part options:
  tol       how far a pixel may differ from the page colour and still count as page (default 34)
  page      (r, g, b) page colour if the box edge is not clean page
  soft      glows and light effects: alpha follows the difference from the page (use with blend 'add')
  fill      with soft: also make enclosed bright centres opaque
  clear     boxes (sheet pixels) wiped to transparent, for labels or neighbouring parts that intrude
  holes     remove enclosed page-coloured gaps of at least this many pixels (default 150, None keeps them)
  bars      drop thin horizontal slivers, the shadow ellipse printed under parts (default True)
  min_area  drop specks smaller than this many pixels (default 40)
  erode     pixels of edge fringe to remove (default 1)
  upright   rotate a part drawn at an angle (a sword, a staff) so its long axis is vertical; flip=True turns it over
  rot       extra rotation in degrees, counter-clockwise
  mirror    flip the part left to right (every part is assembled facing right)
  seed      [(x, y)] points inside the part: only the pieces touching a seed are kept; printed labels are dropped

Outputs
  public/assets/familiars/<id>.png + .json                         the part atlas
  src/rendering/art/familiars/layouts.json                         rigs for every familiar built
  a rest-pose preview PNG per familiar (with --preview-dir, default /tmp/familiar-previews)

Usage:
  python3 art-src/familiars.py [id ...] [--preview-dir DIR] [--no-write]
  python3 art-src/familiars.py --parts id        contact sheet of the cut parts on a dark checker: /tmp/parts-<id>.png
  python3 art-src/familiars.py --grid id x0 y0 x1 y1 [k]   gridded zoom of a sheet region: /tmp/grid-<id>-<n>.png
"""
import importlib.util
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

ART = Path(__file__).resolve().parent
ROOT = ART.parent
SHEETS = ART / 'familiar-sheets'
SPECS = ART / 'familiar_specs'
ATLAS_DIR = ROOT / 'public' / 'assets' / 'familiars'
# Parts are stored at half size: familiars are drawn small, and smooth minification looks cleaner than aliasing.
PART_SCALE = 0.5
LAYOUTS_OUT = ROOT / 'src' / 'rendering' / 'art' / 'familiars' / 'layouts.json'

sys.path.insert(0, str(ART))
from layout_core import Layout, measure, render  # noqa: E402


def _slice():
    spec = importlib.util.spec_from_file_location('mon_slice', ART / 'slice.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def load_specs():
    specs = {}
    for path in sorted(SPECS.glob('*.py')):
        if path.name.startswith('_'):
            continue
        s = importlib.util.spec_from_file_location('cs_' + path.stem, path)
        mod = importlib.util.module_from_spec(s)
        try:
            s.loader.exec_module(mod)
        except Exception as exc:  # a spec being edited must not block the others
            print(f'skipping {path.name}: {exc}', file=sys.stderr)
            continue
        specs[mod.ID] = mod
    return specs


def load_sheet(cid):
    """RGBA array of the sheet, plus the same composited onto white (the page colour the artist saw)."""
    arr = np.array(Image.open(SHEETS / f'{cid}.png').convert('RGBA'))
    a = arr[:, :, 3:4] / 255.0
    flat = (arr[:, :, :3] * a + 255 * (1 - a)).astype(np.uint8)
    return arr, flat


def _rotate(crop, opts):
    """Turns a part drawn at an angle upright (its long axis vertical) and/or by `rot` degrees counter-clockwise.

    upright   rotate the long axis of the part to vertical; `flip` then turns it 180 degrees if the wrong end is up
    rot       extra rotation in degrees, counter-clockwise
    """
    angle = float(opts.get('rot', 0))
    if opts.get('upright'):
        ys, xs = np.nonzero(crop[:, :, 3] > 40)
        pts = np.stack([xs, ys], axis=1).astype(float)
        pts -= pts.mean(axis=0)
        w, v = np.linalg.eigh(np.cov(pts.T))
        vx, vy = v[:, np.argmax(w)]
        angle += np.degrees(np.arctan2(vy, vx)) - 90
        if opts.get('flip'):
            angle += 180
    img = Image.fromarray(crop).rotate(angle, resample=Image.BICUBIC, expand=True)
    arr = np.array(img)
    ys, xs = np.nonzero(arr[:, :, 3] > 8)
    return arr[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]


def cut_part(flat, opts):
    x0, y0, x1, y1 = opts['box']
    rgb = flat[y0:y1, x0:x1].astype(int)
    h, w = rgb.shape[:2]
    ring = np.concatenate([rgb[:2].reshape(-1, 3), rgb[-2:].reshape(-1, 3), rgb[:, :2].reshape(-1, 3), rgb[:, -2:].reshape(-1, 3)])
    page = np.array(opts.get('page') or np.median(ring, axis=0))
    d = np.abs(rgb - page).max(axis=2)
    tol = opts.get('tol', 34)
    if opts.get('soft'):
        lo = tol * 0.5
        alpha = np.clip((d - lo) / 70.0, 0, 1)
        safe = np.maximum(alpha, 1e-3)[..., None]
        color = np.clip(page + (rgb - page) / safe, 0, 255)
        if opts.get('fill'):
            filled = ndi.binary_fill_holes(alpha > 0.5) & (alpha < 0.5)
            color = np.where(filled[..., None], rgb, color)
            alpha = np.maximum(alpha, filled.astype(float))
        out = np.dstack([color, alpha * 255]).astype(np.uint8)
    else:
        cand = d <= tol
        lab, n = ndi.label(cand)
        if n:
            edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist()) - {0}
            sizes = ndi.sum(cand, lab, index=np.arange(1, n + 1))
            holes = opts.get('holes', 150)
            drop = [i + 1 for i, s in enumerate(sizes) if (i + 1) in edge or (holes is not None and s >= holes)]
            bg = np.isin(lab, drop)
        else:
            bg = np.zeros_like(cand)
        solid = ~bg
        for _ in range(opts.get('erode', 1)):
            solid = ndi.binary_erosion(solid, structure=ndi.generate_binary_structure(2, 1), border_value=1)
        alpha = ndi.gaussian_filter(solid.astype(float), 0.6)
        out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    for cx0, cy0, cx1, cy1 in opts.get('clear', []):
        out[max(0, cy0 - y0) : max(0, cy1 - y0), max(0, cx0 - x0) : max(0, cx1 - x0), 3] = 0
    mask = out[:, :, 3] > 24
    if opts.get('seed'):
        raw, rn = ndi.label(mask, structure=np.ones((3, 3)))
        for i, sl in enumerate(ndi.find_objects(raw)):
            bh, bw = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
            if 18 <= bh <= 52 and 60 <= bw <= 250 and bw >= 2.0 * bh and (raw[sl] == i + 1).mean() > 0.45:
                out[:, :, 3][raw == i + 1] = 0
        mask = out[:, :, 3] > 24
        glue = ndi.binary_dilation(mask, structure=np.ones((3, 3)), iterations=opts.get('glue', 4))
        glab, gn = ndi.label(glue, structure=np.ones((3, 3)))
        ys, xs = np.nonzero(mask)
        keep = set()
        for sx, sy in opts['seed']:
            j = np.argmin((xs - (sx - x0)) ** 2 + (ys - (sy - y0)) ** 2)
            keep.add(glab[ys[j], xs[j]])
        out[~np.isin(glab, list(keep)), 3] = 0
        mask = out[:, :, 3] > 24
    if opts.get('main'):
        glue = ndi.binary_dilation(mask, structure=np.ones((3, 3)), iterations=opts.get('glue', 3))
        glab, gn = ndi.label(glue, structure=np.ones((3, 3)))
        if gn:
            gs = ndi.sum(mask, glab, index=np.arange(1, gn + 1))
            big = [i + 1 for i, v in enumerate(gs) if v >= opts['main'] * gs.max()]
            out[~np.isin(glab, big), 3] = 0
            mask = out[:, :, 3] > 24
    lab, n = ndi.label(ndi.binary_dilation(mask, structure=np.ones((3, 3)), iterations=1), structure=np.ones((3, 3)))
    if n:
        sizes = ndi.sum(mask, lab, index=np.arange(1, n + 1))
        boxes = ndi.find_objects(lab)
        keep = []
        for i, s in enumerate(sizes):
            sl = boxes[i]
            bh, bw = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
            bar = bw >= 24 and (bh <= 9 or (bh <= 16 and bw >= 6 * bh))
            if s >= opts.get('min_area', 40) and not (bar and opts.get('bars', True)):
                keep.append(i + 1)
        out[~np.isin(lab, keep), 3] = 0
    ys, xs = np.nonzero(out[:, :, 3] > 8)
    if not len(xs):
        raise ValueError(f'part box {opts["box"]} is empty after keying')
    crop = out[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    if opts.get('upright') or opts.get('rot'):
        crop = _rotate(crop, opts)
    if opts.get('mirror'):
        crop = np.ascontiguousarray(crop[:, ::-1])
    pad = 3
    padded = np.zeros((crop.shape[0] + pad * 2, crop.shape[1] + pad * 2, 4), np.uint8)
    padded[pad : pad + crop.shape[0], pad : pad + crop.shape[1]] = crop
    return Image.fromarray(padded)


def shrink(img, part_scale=PART_SCALE):
    if part_scale == 1:
        return img
    inner = img.crop((3, 3, img.width - 3, img.height - 3))
    inner = inner.resize((max(1, round(inner.width * part_scale)), max(1, round(inner.height * part_scale))), Image.LANCZOS)
    out = Image.new('RGBA', (inner.width + 6, inner.height + 6), (0, 0, 0, 0))
    out.paste(inner, (3, 3))
    return out


def build_atlas(mod, slicer):
    _, flat = load_sheet(mod.ID)
    cut = {name: cut_part(flat, opts) for name, opts in mod.PARTS.items()}
    if hasattr(mod, 'post'):
        cut = mod.post(cut)
    images = {name: shrink(img, getattr(mod, 'PART_SCALE', PART_SCALE)) for name, img in cut.items()}
    atlas, frames = slicer.pack(images)
    ATLAS_DIR.mkdir(parents=True, exist_ok=True)
    atlas.save(ATLAS_DIR / f'{mod.ID}.png', optimize=True)
    meta = {'frames': frames, 'meta': {'image': f'{mod.ID}.png', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1', 'partScale': getattr(mod, 'PART_SCALE', PART_SCALE)}}
    (ATLAS_DIR / f'{mod.ID}.json').write_text(json.dumps(meta, separators=(',', ':')))
    return images


def finalize(L, doc, part_scale=PART_SCALE):
    """Centres the rig on its feet and records its measured size, like the monster layouts."""
    x0, y0, x1, y1 = measure(L, doc)
    u = L.unit
    shift = -(x0 + x1) / 2
    for p in doc['parts']:
        if 'parent' not in p:
            p['x'] = round(p['x'] + shift * u, 2)
    doc['width'] = round((x1 - x0) * u)
    doc['height'] = round(-y0 * u)
    doc['center'] = {'x': 0, 'y': round(y0 * u / 2, 1)}
    doc['imgScale'] = round(u / part_scale, 4)
    doc['radius'] = {'x': round(doc['width'] * 0.3), 'y': round(doc['height'] * 0.3)}
    return (x0 + shift, y0, x1 + shift, y1)


def preview(L, doc, path, bbox):
    x0, y0, x1, y1 = bbox
    canvas = render(L, doc, None, bounds=(int(x0 - 40), int(y0 - 40), int(x1 + 40), int(y1 + 40)), bg=(58, 52, 70, 255))
    d = ImageDraw.Draw(canvas)
    fy = canvas.height - 40
    d.line([(0, fy), (canvas.width, fy)], fill=(255, 220, 90, 255), width=1)
    k = min(2.5, 760 / max(canvas.size))
    canvas.resize((int(canvas.width * k), int(canvas.height * k)), Image.LANCZOS).convert('RGB').save(path)


def parts_sheet(cid):
    spec = load_specs()[cid]
    images = build_atlas(spec, _slice())
    cell = 190
    cols = 5
    rows = (len(images) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * cell, rows * (cell + 18)), (40, 40, 48))
    for yy in range(0, sheet.height, 16):
        for xx in range(0, sheet.width, 16):
            if (xx // 16 + yy // 16) % 2:
                ImageDraw.Draw(sheet).rectangle([xx, yy, xx + 15, yy + 15], fill=(56, 56, 66))
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)
    d = ImageDraw.Draw(sheet)
    for i, (name, img) in enumerate(images.items()):
        k = min(1.0, (cell - 8) / img.width, (cell - 8) / img.height)
        im = img.resize((max(1, int(img.width * k)), max(1, int(img.height * k))), Image.LANCZOS)
        cx, cy = (i % cols) * cell, (i // cols) * (cell + 18)
        sheet.paste(im, (cx + (cell - im.width) // 2, cy + 16 + (cell - im.height) // 2), im)
        d.text((cx + 4, cy + 2), f'{name} {img.width - 6}x{img.height - 6}', fill=(120, 255, 140), font=font)
    out = Path(f'/tmp/parts-{cid}.png')
    sheet.save(out)
    print(out)


def grid(cid, x0, y0, x1, y1, k=4):
    arr = Image.open(SHEETS / f'{cid}.png').convert('RGBA')
    bg = Image.new('RGBA', arr.size, (255, 255, 255, 255))
    bg.alpha_composite(arr)
    crop = bg.crop((x0, y0, x1, y1)).resize(((x1 - x0) * k, (y1 - y0) * k), Image.LANCZOS)
    d = ImageDraw.Draw(crop)
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)
    step = 10 if (x1 - x0) <= 160 else 20
    for x in range((x0 // step + 1) * step, x1, step):
        major = x % (step * 5) == 0
        d.line([((x - x0) * k, 0), ((x - x0) * k, crop.height)], fill=(255, 0, 80, 200 if major else 70), width=1)
        if major:
            d.text(((x - x0) * k + 2, 2), str(x), fill=(220, 0, 60, 255), font=font)
    for y in range((y0 // step + 1) * step, y1, step):
        major = y % (step * 5) == 0
        d.line([(0, (y - y0) * k), (crop.width, (y - y0) * k)], fill=(0, 120, 255, 200 if major else 70), width=1)
        if major:
            d.text((2, (y - y0) * k + 2), str(y), fill=(0, 80, 220, 255), font=font)
    n = 0
    while Path(f'/tmp/grid-{cid}-{n}.png').exists():
        n += 1
    out = Path(f'/tmp/grid-{cid}-{n}.png')
    crop.convert('RGB').save(out)
    print(out)


def main(argv):
    if argv and argv[0] == '--parts':
        parts_sheet(argv[1])
        return
    if argv and argv[0] == '--grid':
        grid(argv[1], *[int(v) for v in argv[2:6]], *([int(argv[6])] if len(argv) > 6 else []))
        return
    prev = Path('/tmp/familiar-previews')
    if '--preview-dir' in argv:
        i = argv.index('--preview-dir')
        prev = Path(argv[i + 1])
        del argv[i : i + 2]
    write = '--no-write' not in argv
    ids = [a for a in argv if not a.startswith('--')]
    prev.mkdir(parents=True, exist_ok=True)
    slicer = _slice()
    docs = json.loads(LAYOUTS_OUT.read_text()) if LAYOUTS_OUT.exists() else {}
    for cid, mod in load_specs().items():
        if ids and cid not in ids:
            continue
        build_atlas(mod, slicer)
        L, doc = mod.layout(lambda *a, **kw: Layout(*a, atlas=ATLAS_DIR, **kw))
        bbox = finalize(L, doc, getattr(mod, 'PART_SCALE', PART_SCALE))
        doc['monster'] = cid
        docs[cid] = doc
        preview(L, doc, prev / f'{cid}.png', bbox)
        print(cid, 'parts', len(mod.PARTS), 'rig parts', len(doc['parts']), 'height', doc['height'], 'width', doc['width'])
    if write:
        LAYOUTS_OUT.parent.mkdir(parents=True, exist_ok=True)
        LAYOUTS_OUT.write_text(json.dumps(docs, indent=1))


if __name__ == '__main__':
    main(sys.argv[1:])
