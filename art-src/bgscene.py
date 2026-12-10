#!/usr/bin/env python3
"""Builds the layered, animated realm backgrounds from the supplied environment sheets.

Each realm has a spec in art-src/bg_specs/<realm>.py describing which parts to cut out of the sheet
(art-src/bg-sheets/<realm>.png), how to stack them into a 720x1280 "design" scene, how each layer moves,
and where companions stand. The script writes

  public/assets/backgrounds/scene-<realm>.png/.json   the part atlas
  src/rendering/art/backgrounds/scenes.json          layers and perches for every realm
  a preview PNG per realm (rest pose, with markers for the monster, guardian and every perch)

Usage:
  python3 art-src/bgscene.py [realm ...] [--preview-dir DIR] [--no-write]
  python3 art-src/bgscene.py --annotate realm       writes /tmp/bg-<realm>-grid.png for picking crop boxes

Spec fields (all coordinates are design pixels, x right, y down, scene is 720 wide and 1280 tall):

  REALM   realm id
  KEY     optional dict(ref=(r,g,b), tol=int, large=int) for page keying (see slice.key_background)
  PARTS   name -> dict(box=(x0,y0,x1,y1) in sheet pixels, key=True, clear=[boxes], ext=['top','bottom'], min_area=30)
          key=False cuts an opaque rectangle (sky, water). ext adds frames "<name>@top"/"<name>@bottom": a
          one pixel strip of that edge, stretched to fill space above or below a part.
  LAYERS  back to front. Normal layers are drawn behind the actors, front=True layers above them.
          image    dict(id, frame, x, y, anchor='bc', w=design width | scale, flip, alpha, blend, front, animOnly, motion)
          stretch  dict(id, frame, x, y, anchor, stretch=(w, h))             a frame stretched over a rectangle
          tile     dict(id, kind='tile', frame, x, y, w, h, scale, alpha, blend, front, motion)   repeating fill
          gradient dict(id, kind='gradient', y0, y1, top, bottom)            full width, colours '#rrggbb' or '@frame:top'
          motion   a dict or a list of dicts:
                   bob     ax, ay, period, phase        sine offset in design pixels (perch layers may only bob)
                   sway    deg, period, phase           rotation about the anchor
                   pulse   min, max, period, phase      alpha oscillation
                   breathe amp, period, phase           scale oscillation
                   drift   speed                        tile layers: texture scroll in px/s along x
                   flow    speed                        tile layers: texture scroll along y
          animOnly layers (mist, sparkle, glow) are skipped when the player turns background animation off.
  PERCHES where companions stand, strongest companion first: dict(layer=id or None, x, y, size=1.0, face=1)
          (x, y) is the feet position at rest; a perch on a bobbing layer follows it. size scales the companion
          (1.0 = front of the party). face 1 looks right, -1 looks left.
"""
import importlib.util
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as ndi

ART = Path(__file__).resolve().parent
ROOT = ART.parent
SHEETS = ART / 'bg-sheets'
SPECS = ART / 'bg_specs'
ATLAS_OUT = ROOT / 'public' / 'assets' / 'backgrounds'
SCENES_OUT = ROOT / 'src' / 'rendering' / 'art' / 'backgrounds' / 'scenes.json'

UPSCALE = 2
W, H = 720, 1280
GUARDIAN_FEET = 912
MONSTER_FEET = 806
UI_CUTOFF = 985
SAFE_X = (65, 655)
ANCHORS = {
    'tl': (0, 0), 'tc': (0.5, 0), 'tr': (1, 0), 'cl': (0, 0.5), 'c': (0.5, 0.5), 'cr': (1, 0.5),
    'bl': (0, 1), 'bc': (0.5, 1), 'br': (1, 1),
}


def _slice_module():
    spec = importlib.util.spec_from_file_location('mon_slice', ART / 'slice.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def load_specs():
    specs = {}
    for path in sorted(SPECS.glob('*.py')):
        s = importlib.util.spec_from_file_location(path.stem, path)
        mod = importlib.util.module_from_spec(s)
        try:
            s.loader.exec_module(mod)
        except Exception as exc:  # a spec being edited must not block the others
            print(f'skipping {path.name}: {exc}', file=sys.stderr)
            continue
        specs[mod.REALM] = mod
    return specs


def load_sheet(mod, slicer):
    arr = np.array(Image.open(SHEETS / getattr(mod, 'SHEET', f'{mod.REALM}.png')).convert('RGBA'))
    raw = arr.copy()
    keyed = slicer.key_background(arr, **getattr(mod, 'KEY', {}))
    return raw, keyed


def cut_part(raw, keyed, p):
    x0, y0, x1, y1 = p['box']
    if p.get('key', True):
        crop = keyed[y0:y1, x0:x1].copy()
        for cx0, cy0, cx1, cy1 in p.get('clear', []):
            crop[max(0, cy0 - y0) : max(0, cy1 - y0), max(0, cx0 - x0) : max(0, cx1 - x0), 3] = 0
        mask = crop[:, :, 3] > 24
        lab, n = ndi.label(ndi.binary_dilation(mask, structure=np.ones((3, 3)), iterations=1), structure=np.ones((3, 3)))
        if n:
            sizes = ndi.sum(mask, lab, index=np.arange(1, n + 1))
            keep = [i + 1 for i, s in enumerate(sizes) if s >= p.get('min_area', 30)]
            crop[~np.isin(lab, keep), 3] = 0
        ys, xs = np.nonzero(crop[:, :, 3] > 8)
        if len(xs) == 0:
            raise SystemExit(f'part box {p["box"]} is empty after keying')
        crop = crop[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    else:
        crop = raw[y0:y1, x0:x1].copy()
        a = crop[:, :, 3:4] / 255.0
        crop[:, :, :3] = (crop[:, :, :3] * a + 255 * (1 - a)).astype(np.uint8)
        crop[:, :, 3] = 255
    img = Image.fromarray(crop)
    big = img.resize((img.width * UPSCALE, img.height * UPSCALE), Image.LANCZOS)
    if p.get('key', True):
        # Resizing straight-alpha images bleeds the page colour into the edge; keep colour where there is alpha.
        a = big.getchannel('A')
        rgb = img.convert('RGB').resize(big.size, Image.LANCZOS)
        big = Image.merge('RGBA', (*rgb.split(), a))
    big = big.filter(ImageFilter.UnsharpMask(radius=1.4, percent=55, threshold=2))
    return big


def edge_strip(img, side):
    arr = np.array(img)
    band = arr[:8] if side == 'top' else arr[-8:]
    a = band[:, :, 3:4].astype(float)
    num = (band[:, :, :3] * a).sum(axis=0)
    den = np.maximum(a.sum(axis=0), 1)
    row = (num / den).astype(np.uint8)
    cov = np.minimum(255, a.sum(axis=0)[:, 0] * 255 / (a.shape[0] * 255)).astype(np.uint8)
    out = np.zeros((1, arr.shape[1], 4), np.uint8)
    out[0, :, :3] = row
    out[0, :, 3] = 255
    smooth = ndi.gaussian_filter1d(out.astype(float), sigma=max(6, arr.shape[1] / 7), axis=1, mode='nearest')
    strip = Image.fromarray(smooth.astype(np.uint8))
    return strip.resize((strip.width, 4))


def pack(images):
    order = sorted(images.items(), key=lambda kv: -kv[1].height)
    width = 1024
    gap = 4
    x = y = row = 0
    placed = {}
    for key, img in order:
        if x + img.width + gap > width:
            x, y, row = 0, y + row + gap, 0
        placed[key] = (x, y)
        x += img.width + gap
        row = max(row, img.height)
    height = y + row + gap
    atlas = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    frames = {}
    for key, (px, py) in placed.items():
        img = images[key]
        atlas.paste(img, (px, py))
        # Extrude the border pixels by one so linear filtering never samples a neighbouring part.
        arr = np.array(img)
        for dx, dy, sl in ((-1, 0, arr[:, :1]), (img.width, 0, arr[:, -1:]), (0, -1, arr[:1]), (0, img.height, arr[-1:])):
            if px + dx >= 0 and py + dy >= 0:
                atlas.paste(Image.fromarray(sl), (px + dx, py + dy))
        frames[key] = {
            'frame': {'x': px, 'y': py, 'w': img.width, 'h': img.height},
            'rotated': False,
            'trimmed': False,
            'spriteSourceSize': {'x': 0, 'y': 0, 'w': img.width, 'h': img.height},
            'sourceSize': {'w': img.width, 'h': img.height},
        }
    return atlas, frames


def resolve_color(value, images):
    if not isinstance(value, str) or not value.startswith('@'):
        return value
    name, side = value[1:].split(':')
    arr = np.array(images[name])
    band = arr[:6] if side == 'top' else arr[-6:]
    m = band[:, :, 3] > 128
    rgb = band[:, :, :3][m].mean(axis=0) if m.any() else np.zeros(3)
    return '#%02x%02x%02x' % tuple(int(v) for v in rgb)


def build_realm(mod, slicer, preview_dir):
    raw, keyed = load_sheet(mod, slicer)
    images = {}
    for name, p in mod.PARTS.items():
        images[name] = cut_part(raw, keyed, p)
        for side in p.get('ext', []):
            images[f'{name}@{side}'] = edge_strip(images[name], side)
    atlas, frames = pack(images)
    ATLAS_OUT.mkdir(parents=True, exist_ok=True)
    atlas.save(ATLAS_OUT / f'scene-{mod.REALM}.png', optimize=True)
    meta = {'frames': frames, 'meta': {'image': f'scene-{mod.REALM}.png', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1'}}
    (ATLAS_OUT / f'scene-{mod.REALM}.json').write_text(json.dumps(meta, separators=(',', ':')))

    layers = []
    for spec in mod.LAYERS:
        layers.append(normalise_layer(spec, images))
    ids = [l['id'] for l in layers]
    if len(set(ids)) != len(ids):
        raise SystemExit(f'{mod.REALM}: duplicate layer ids')
    perches = []
    for p in mod.PERCHES:
        if p.get('layer') and p['layer'] not in ids:
            raise SystemExit(f'{mod.REALM}: perch layer {p["layer"]} does not exist')
        perches.append({'layer': p.get('layer'), 'x': p['x'], 'y': p['y'], 'size': p.get('size', 1.0), 'face': p.get('face', 1)})
    doc = {'atlas': f'scene-{mod.REALM}', 'layers': layers, 'perches': perches}
    path = preview_dir / f'{mod.REALM}.png'
    render_preview(doc, images, path)
    print(mod.REALM, len(images), 'frames', atlas.size, len(layers), 'layers', len(perches), 'perches')
    return doc


def normalise_layer(spec, images):
    kind = spec.get('kind', 'stretch' if 'stretch' in spec else 'image')
    out = {'id': spec['id'], 'kind': kind}
    for k in ('alpha', 'blend', 'front', 'animOnly', 'flip'):
        if k in spec:
            out[k] = spec[k]
    motion = spec.get('motion')
    if motion:
        out['motion'] = motion if isinstance(motion, list) else [motion]
    if kind == 'gradient':
        out.update(y0=spec['y0'], y1=spec['y1'], top=resolve_color(spec['top'], images), bottom=resolve_color(spec['bottom'], images))
        return out
    frame = spec['frame']
    if frame not in images:
        raise SystemExit(f'layer {spec["id"]}: unknown frame {frame}')
    fw, fh = images[frame].size
    out['frame'] = frame
    if kind == 'tile':
        out.update(x=spec['x'], y=spec['y'], w=spec['w'], h=spec['h'], scale=spec.get('scale', 1.0 / UPSCALE))
        out['ax'], out['ay'] = ANCHORS[spec.get('anchor', 'tl')]
        return out
    out['ax'], out['ay'] = ANCHORS[spec.get('anchor', 'bc')]
    out['x'], out['y'] = spec['x'], spec['y']
    if kind == 'stretch':
        out['sx'], out['sy'] = spec['stretch'][0] / fw, spec['stretch'][1] / fh
    elif 'w' in spec:
        out['sx'] = out['sy'] = spec['w'] / fw
    else:
        s = spec.get('scale', 1.0) / UPSCALE
        out['sx'] = out['sy'] = s
    for k in ('sx', 'sy'):
        out[k] = round(out[k], 5)
    return out


def hex_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def render_preview(doc, images, path):
    x_pad, y_pad = 80, 300
    canvas = np.zeros((H + y_pad + 200, W + 2 * x_pad, 3), float)
    canvas[:] = (24, 22, 30)

    def paste(img, x, y, alpha=1.0, blend='normal'):
        arr = np.array(img).astype(float)
        h, w = arr.shape[:2]
        cx0, cy0 = max(0, x), max(0, y)
        cx1, cy1 = min(canvas.shape[1], x + w), min(canvas.shape[0], y + h)
        if cx1 <= cx0 or cy1 <= cy0:
            return
        src = arr[cy0 - y : cy1 - y, cx0 - x : cx1 - x]
        a = src[:, :, 3:4] / 255.0 * alpha
        dst = canvas[cy0:cy1, cx0:cx1]
        if blend == 'add':
            canvas[cy0:cy1, cx0:cx1] = np.minimum(255, dst + src[:, :, :3] * a)
        elif blend == 'screen':
            canvas[cy0:cy1, cx0:cx1] = 255 - (255 - dst) * (255 - src[:, :, :3] * a) / 255
        else:
            canvas[cy0:cy1, cx0:cx1] = dst * (1 - a) + src[:, :, :3] * a

    def draw_layer(layer):
        if layer['kind'] == 'gradient':
            y0, y1 = layer['y0'] + y_pad, layer['y1'] + y_pad
            top, bottom = np.array(hex_rgb(layer['top']), float), np.array(hex_rgb(layer['bottom']), float)
            ys = np.arange(max(0, y0), min(canvas.shape[0], y1))
            if len(ys):
                t = ((ys - y0) / max(1, y1 - y0))[:, None, None]
                canvas[ys[0] : ys[-1] + 1, :, :] = top * (1 - t) + bottom * t
            return
        img = images[layer['frame']]
        if layer['kind'] == 'tile':
            s = layer['scale']
            tw, th = max(1, round(img.width * s)), max(1, round(img.height * s))
            tile = img.resize((tw, th), Image.LANCZOS)
            x0 = round(layer['x'] - layer['ax'] * layer['w']) + x_pad
            y0 = round(layer['y'] - layer['ay'] * layer['h']) + y_pad
            for ty in range(0, int(layer['h']), th):
                for tx in range(0, int(layer['w']), tw):
                    crop = tile.crop((0, 0, min(tw, int(layer['w']) - tx), min(th, int(layer['h']) - ty)))
                    paste(crop, x0 + tx, y0 + ty, layer.get('alpha', 1.0), layer.get('blend', 'normal'))
            return
        tw, th = max(1, round(img.width * layer['sx'])), max(1, round(img.height * layer['sy']))
        scaled = img.resize((tw, th), Image.LANCZOS)
        if layer.get('flip'):
            scaled = scaled.transpose(Image.FLIP_LEFT_RIGHT)
        x = round(layer['x'] - layer['ax'] * tw) + x_pad
        y = round(layer['y'] - layer['ay'] * th) + y_pad
        paste(scaled, x, y, layer.get('alpha', 1.0), layer.get('blend', 'normal'))

    for layer in doc['layers']:
        if not layer.get('front'):
            draw_layer(layer)

    out = Image.fromarray(canvas.astype(np.uint8)).convert('RGBA')
    over = Image.new('RGBA', out.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(over)
    ox, oy = x_pad, y_pad
    d.rectangle([ox + 330, oy + GUARDIAN_FEET - 150, ox + 390, oy + GUARDIAN_FEET], outline=(80, 255, 80, 255), width=2)
    d.rectangle([ox + 65, oy + MONSTER_FEET - 570, ox + 655, oy + MONSTER_FEET], outline=(255, 70, 70, 200), width=2)
    for i, p in enumerate(doc['perches']):
        h = 138 * p['size']
        w = 90 * p['size']
        px, py = ox + p['x'], oy + p['y']
        d.rectangle([px - w / 2, py - h, px + w / 2, py], fill=(255, 220, 60, 70), outline=(255, 220, 60, 255), width=2)
        d.ellipse([px - 5, py - 5, px + 5, py + 5], fill=(255, 60, 60, 255))
        d.text((px - 4, py - h + 3), str(i), fill=(255, 255, 255, 255), font=ImageFont.load_default())
    out = Image.alpha_composite(out, over)
    canvas2 = np.array(out.convert('RGB')).astype(float)
    canvas[:] = canvas2
    for layer in doc['layers']:
        if layer.get('front'):
            draw_layer(layer)
    out = Image.fromarray(canvas.astype(np.uint8)).convert('RGBA')
    shade = Image.new('RGBA', out.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    sd.rectangle([0, oy + UI_CUTOFF, out.width, out.height], fill=(0, 0, 0, 140))
    sd.rectangle([0, 0, ox + SAFE_X[0], out.height], fill=(0, 0, 0, 90))
    sd.rectangle([ox + SAFE_X[1], 0, out.width, out.height], fill=(0, 0, 0, 90))
    sd.line([0, oy + GUARDIAN_FEET, out.width, oy + GUARDIAN_FEET], fill=(80, 255, 80, 120), width=1)
    sd.line([0, oy + MONSTER_FEET, out.width, oy + MONSTER_FEET], fill=(255, 70, 70, 120), width=1)
    out = Image.alpha_composite(out, shade).convert('RGB')
    out = out.crop((ox - 40, oy, ox + W + 40, oy + H))
    path.parent.mkdir(parents=True, exist_ok=True)
    out.save(path)


def annotate(realm):
    mods = load_specs()
    sheet = SHEETS / f'{realm}.png'
    mod = mods.get(realm)
    if mod is not None:
        sheet = SHEETS / getattr(mod, 'SHEET', f'{realm}.png')
    im = Image.open(sheet).convert('RGBA')
    k = 3
    bg = Image.new('RGBA', im.size, (255, 0, 255, 255))
    bg.alpha_composite(im)
    big = bg.resize((im.width * k, im.height * k), Image.LANCZOS).convert('RGB')
    d = ImageDraw.Draw(big)
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
    for x in range(0, im.width, 25):
        d.line([(x * k, 0), (x * k, im.height * k)], fill=(255, 255, 0) if x % 50 == 0 else (120, 120, 0), width=1)
        if x % 50 == 0:
            d.text((x * k + 2, 2), str(x), fill=(255, 255, 0), font=font)
    for y in range(0, im.height, 25):
        d.line([(0, y * k), (im.width * k, y * k)], fill=(0, 255, 255) if y % 50 == 0 else (0, 120, 120), width=1)
        if y % 50 == 0:
            d.text((2, y * k + 2), str(y), fill=(0, 255, 255), font=font)
    if mod is not None:
        for name, p in mod.PARTS.items():
            x0, y0, x1, y1 = p['box']
            d.rectangle([x0 * k, y0 * k, x1 * k, y1 * k], outline=(60, 255, 60), width=2)
            d.text((x0 * k + 3, y0 * k + 3), name, fill=(60, 255, 60), font=font)
    out = Path('/tmp') / f'bg-{realm}-grid.png'
    big.save(out)
    print(out, im.size)


if __name__ == '__main__':
    args = sys.argv[1:]
    if args and args[0] == '--annotate':
        for r in args[1:]:
            annotate(r)
        sys.exit(0)
    preview = Path('/tmp/bg-previews')
    if '--preview-dir' in args:
        i = args.index('--preview-dir')
        preview = Path(args[i + 1])
        del args[i : i + 2]
    write = '--no-write' not in args
    args = [a for a in args if a != '--no-write']
    slicer = _slice_module()
    specs = load_specs()
    docs = json.loads(SCENES_OUT.read_text()) if SCENES_OUT.exists() else {}
    for realm, mod in specs.items():
        if args and realm not in args:
            continue
        docs[realm] = build_realm(mod, slicer, preview)
    if write:
        SCENES_OUT.parent.mkdir(parents=True, exist_ok=True)
        SCENES_OUT.write_text(json.dumps(docs, indent=1))
