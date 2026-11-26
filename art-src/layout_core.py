#!/usr/bin/env python3
"""Layout helpers: rest-pose assembly of sliced parts, JSON export and a PIL preview renderer.

Each layout lists parts in draw order with absolute rest positions (design pixels, origin at the feet,
y up is negative). The script converts them to pivot-relative offsets in world units, writes
src/rendering/art/monsters/sprites/layouts.json and renders a rest-pose preview PNG per monster.

Usage: python3 art-src/layouts.py [monster-id ...] [--preview-dir DIR]
"""
import json
import math
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ATLAS = ROOT / 'public' / 'assets' / 'monsters'
OUT = ROOT / 'src' / 'rendering' / 'art' / 'monsters' / 'sprites' / 'layouts.json'


class Layout:
    def __init__(self, monster, unit=1.0, hover=0, atlas=None):
        self.monster = monster
        self.atlas_dir = Path(atlas) if atlas else ATLAS
        self.unit = unit
        self.hover = hover
        atlas = json.loads((self.atlas_dir / f'{monster}.json').read_text())
        self.part_scale = atlas.get('meta', {}).get('partScale', 1)
        self.size = {k: ((v['frame']['w'] - 6) / self.part_scale, (v['frame']['h'] - 6) / self.part_scale) for k, v in atlas['frames'].items()}
        self.parts = []
        self.abs = {}
        self.meta = {}
        self.thigh_phase = {}
        self.thigh_speed = 1.5

    def add(self, name, img=None, at=(0, 0), pivot=(0.5, 0.5), parent=None, behind=False, rot=0.0, scale=1.0, flip=False,
            alpha=None, add=False, flash=True, idle=None):
        """Places part `img` with its centre at design position `at`; `pivot` is the rotation point as image fractions."""
        w, h = self.size[img] if img else (0, 0)
        px, py = pivot
        pivot_abs = (at[0] + (px - 0.5) * w * scale, at[1] + (py - 0.5) * h * scale) if img else at
        self.abs[name] = pivot_abs
        pa = self.abs[parent] if parent else (0, 0)
        rel = (pivot_abs[0] - pa[0], pivot_abs[1] - pa[1])
        u = self.unit
        spec = {'name': name, 'img': img, 'x': round(rel[0] * u, 2), 'y': round(rel[1] * u, 2), 'ox': px, 'oy': py}
        if parent:
            spec['parent'] = parent
        if behind:
            spec['behind'] = True
        if rot:
            spec['rotation'] = round(rot, 4)
        if scale != 1:
            spec['scale'] = scale
        if flip:
            spec['flipX'] = True
        if alpha is not None:
            spec['alpha'] = alpha
        if add:
            spec['blend'] = 'add'
        if not flash:
            spec['noFlash'] = True
        if idle or name.startswith(('shin_', 'torso')):
            i = self.livelier(name, dict(idle or {}))
            for k in ('x', 'y'):
                if k in i:
                    i[k] = round(i[k] * u, 3)
            spec['idle'] = i
        self.parts.append(spec)
        return name

    ROT_GAIN = 3.4
    MOVE_GAIN = 3.2
    SCALE_GAIN = 2.6
    SPEED_GAIN = 1.35

    def livelier(self, name, i):
        """Turns the gentle authored motion into readable animation: bigger swings, faster beat, legs that alternate,
        a torso that shifts its weight and shins that follow the thigh."""
        if name.startswith('torso'):
            i.setdefault('rot', 0.02)
            i.setdefault('rotSpeed', 1.1)
            i.setdefault('x', 1.6)
            i.setdefault('moveSpeed', 1.1)
            i.setdefault('phase', 0.4)
        if name.startswith('shin_'):
            i.update({'rot': 0.016, 'rotSpeed': self.thigh_speed, 'phase': self.thigh_phase.get(name[5:], 0) + 1.0})
        if name.startswith('thigh_'):
            i['rot'] = max(i.get('rot', 0), 0.022)
            i['phase'] = 0.0 if name.endswith('_l') else math.pi
            self.thigh_phase[name[6:]] = i['phase']
            self.thigh_speed = i.get('rotSpeed', 1.5)
        for k, gain in (('rot', self.ROT_GAIN), ('x', self.MOVE_GAIN), ('y', self.MOVE_GAIN), ('sx', self.SCALE_GAIN), ('sy', self.SCALE_GAIN)):
            if k in i:
                i[k] = i[k] * gain
        for k in ('rotSpeed', 'moveSpeed', 'scaleSpeed'):
            if k in i:
                i[k] = round(i[k] * self.SPEED_GAIN, 3)
        return i

    def finish(self, height, width, center, radius, shift=0):
        for p in self.parts:
            if 'parent' not in p:
                p['x'] = round(p['x'] + shift * self.unit, 2)
        center = (center[0] + shift, center[1])
        self.meta = {
            'unit': self.unit, 'hover': self.hover, 'height': height, 'width': width,
            'center': {'x': center[0] * self.unit, 'y': center[1] * self.unit},
            'radius': {'x': radius[0] * self.unit, 'y': radius[1] * self.unit},
        }
        return {'monster': self.monster, **self.meta, 'parts': self.parts}


def render(layout, doc, path, bounds=(-340, -680, 340, 60), bg=(58, 52, 70, 255)):
    atlas = Image.open(layout.atlas_dir / f"{layout.monster}.png").convert('RGBA')
    meta = json.loads((layout.atlas_dir / f"{layout.monster}.json").read_text())
    frames = meta['frames']
    part_scale = meta.get('meta', {}).get('partScale', 1)
    u = layout.unit
    sx0, sy0, sx1, sy1 = bounds
    canvas = Image.new('RGBA', (int((sx1 - sx0)), int((sy1 - sy0))), bg)
    parts = {p['name']: p for p in doc['parts']}
    kids = {}
    for p in doc['parts']:
        kids.setdefault(p.get('parent'), []).append(p)

    def draw(p, m):
        a, b, c, d, e, f = m
        x, y = p['x'] / u, p['y'] / u
        # translate to pivot, then rotate and scale
        rot = p.get('rotation', 0)
        s = p.get('scale', 1)
        ca, sa = math.cos(rot) * s, math.sin(rot) * s
        local = (ca, -sa, x, sa, ca, y)
        m2 = mul(m, local)
        order = []
        if p['img']:
            order.append(('img', p))
        for k in kids.get(p['name'], []):
            if k.get('behind'):
                order.insert(0, ('kid', k))
            else:
                order.append(('kid', k))
        for kind, item in order:
            if kind == 'img':
                blit(item, m2)
            else:
                draw(item, m2)

    def blit(p, m):
        fr = frames[p['img']]['frame']
        img = atlas.crop((fr['x'] + 3, fr['y'] + 3, fr['x'] + fr['w'] - 3, fr['y'] + fr['h'] - 3))
        if part_scale != 1:
            img = img.resize((round(img.width / part_scale), round(img.height / part_scale)), Image.BICUBIC)
        if p.get('flipX'):
            img = img.transpose(Image.FLIP_LEFT_RIGHT)
        w, h = img.size
        # image pixel (i, j) -> local (i - ox*w, j - oy*h) -> canvas via m
        ox, oy = p['ox'] * w, p['oy'] * h
        T = mul(m, (1, 0, -ox, 0, 1, -oy))
        T = mul((1, 0, -sx0, 0, 1, -sy0), T)
        inv = invert(T)
        layer = img.transform(canvas.size, Image.AFFINE, inv, resample=Image.BICUBIC)
        if p.get('alpha') is not None:
            layer.putalpha(layer.getchannel('A').point(lambda v: int(v * p['alpha'])))
        canvas.alpha_composite(layer)

    for p in kids.get(None, []):
        draw(p, (1, 0, 0, 0, 1, 0))
    if path is None:
        return canvas
    canvas.convert('RGB').save(path)


def measure(layout, doc, threshold=110):
    """Rest-pose bounding box of the opaque art in design pixels: (x0, y0, x1, y1)."""
    bounds = (-700, -900, 700, 120)
    canvas = render(layout, doc, None, bounds=bounds, bg=(0, 0, 0, 0))
    box = canvas.getchannel('A').point(lambda v: 255 if v >= threshold else 0).getbbox()
    return (box[0] + bounds[0], box[1] + bounds[1], box[2] + bounds[0], box[3] + bounds[1])


def mul(m, n):
    a, b, c, d, e, f = m
    p, q, r, s, t, v = n
    return (a * p + b * s, a * q + b * t, a * r + b * v + c, d * p + e * s, d * q + e * t, d * r + e * v + f)


def invert(m):
    a, b, c, d, e, f = m
    det = a * e - b * d
    ia, ib, id_, ie = e / det, -b / det, -d / det, a / det
    return (ia, ib, -(ia * c + ib * f), id_, ie, -(id_ * c + ie * f))


LAYOUTS = {}


def layout(fn):
    LAYOUTS[fn.__name__.replace('_', '-')] = fn
    return fn
