#!/usr/bin/env python3
"""Cuts the layered part sheets in art-src/sheets into per-monster texture atlases.

Each sheet is a transparent PNG with labelled parts. The script erases the dark label plates
(heals the holes they leave inside a part), finds every part as a connected component, picks the
ones listed in PARTS and packs them into public/assets/monsters/<id>.png plus a Phaser atlas JSON.

Usage: python3 art-src/slice.py [monster-id ...]   (needs pillow, numpy, scipy)
"""
import json
import sys
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
SHEETS = ROOT / 'art-src' / 'sheets'
OUT = ROOT / 'public' / 'assets' / 'monsters'

PLATE_FILL = {'hollow-king': (37, 21, 37)}

# Label plates that overlap parts and could not be found automatically: (x0, y0, x1, y1) in sheet pixels.
EXTRA_CLEAR = {
    'hollow-wolf': [(160, 182, 225, 206), (88, 518, 188, 540)],
    'corrupted-treant': [(148, 470, 234, 492)],
    'thorn-beast': [(256, 218, 284, 238), (342, 453, 404, 475), (438, 525, 499, 545), (746, 391, 770, 412)],
    'moss-golem': [(652, 235, 674, 254), (546, 309, 624, 330), (250, 0, 650, 56)],
    'forest-wraith': [(608, 366, 640, 392)],
    'hollow-king': [
        (47, 59, 111, 83), (247, 154, 353, 180), (377, 164, 428, 189), (495, 169, 548, 193), (609, 154, 693, 180),
        (719, 154, 803, 180), (535, 225, 606, 246), (669, 225, 741, 246), (535, 308, 606, 330), (630, 308, 685, 330),
        (687, 308, 755, 330), (757, 308, 813, 330), (595, 394, 673, 414), (669, 394, 745, 414), (744, 394, 818, 414),
        (261, 372, 335, 394), (345, 372, 433, 394), (437, 372, 513, 394), (262, 505, 328, 528), (335, 505, 393, 528),
        (397, 505, 458, 528), (262, 575, 328, 598), (335, 575, 393, 598), (397, 575, 465, 598), (477, 573, 533, 595),
        (541, 573, 657, 597), (727, 446, 808, 469), (707, 521, 805, 543), (705, 576, 803, 598), (52, 495, 228, 521),
    ],
}

# Dark areas inside art that look like label plates: detection is suppressed here.
NO_PLATE = {
    'geode-beast': [(400, 110, 455, 150)],
}

EXTRA_CLEAR['geode-beast'] = [
    (660, 112, 732, 132), (743, 112, 813, 132), (666, 168, 738, 190), (743, 168, 815, 190),
    (413, 456, 492, 478), (516, 456, 596, 478), (618, 456, 702, 478), (720, 456, 800, 478),
]

# part name -> component numbers (see segment()). A "n@x0,y0,x1,y1" entry keeps only that window of component n.
BACKGROUND = {}

# Sheets whose labels are separate components (never listed in PARTS), so plate erasing is skipped.
RAW_SHEETS = set()

PARTS = {
    'corrupted-treant': {
        'head': ['0'], 'torso': ['2'], 'upper_arm_l': ['3'], 'upper_arm_r': ['4'], 'forearm_l': ['5'], 'forearm_r': ['8'],
        'claw_l': ['12'], 'claw_r': ['13'], 'thigh_l': ['9'], 'thigh_r': ['10'], 'shin_l': ['14'], 'shin_r': ['15'],
        'foot_l': ['21'], 'foot_r': ['22'], 'cloak': ['11'], 'moss_1': ['16'], 'moss_2': ['17'], 'moss_3': ['18'], 'moss_4': ['19'],
        'branch_1': ['20'], 'branch_2a': ['23'], 'branch_2b': ['24'], 'branch_3': ['29'],
        'crystal_large': ['25'], 'crystal_medium': ['26'], 'crystal_small_1': ['27'], 'crystal_small_2': ['28'], 'crystal_small_3': ['30'],
    },
    'hollow-wolf': {
        'head': ['0'], 'jaw_open': ['5'], 'jaw_closed': ['11'], 'chest_fur': ['1'], 'shoulder_fur': ['2'], 'neck_fur': ['6'],
        'tail_tuft_a': ['3'], 'tail_tuft_b': ['4'], 'tail': ['8'], 'tail_root': ['9'], 'tail_alt_a': ['16'], 'tail_alt_b': ['23'],
        'torso': ['7'], 'heart': ['15'], 'rib_1': ['10'], 'rib_2': ['12'], 'rib_3': ['17'], 'rib_4': ['18'], 'rib_5': ['19'], 'rib_6': ['20'],
        'rib_7': ['13'], 'rib_8': ['14'], 'rib_9': ['21'],
        'front_upper_l': ['24'], 'front_upper_r': ['25'], 'rear_upper_l': ['26'], 'rear_upper_r': ['27'],
        'front_leg_l': ['28'], 'front_leg_r': ['29'], 'rear_leg_l': ['30'], 'rear_leg_r': ['31'],
    },
    'thorn-beast': {
        'head': ['2'], 'jaw_lower': ['3'], 'jaw_open': ['4'], 'neck': ['5'], 'horn_big_l': ['6'], 'horn_big_r': ['9'],
        'horn_small_l': ['7'], 'horn_small_r': ['8'], 'shoulder_l': ['10'], 'shoulder_r': ['12'], 'torso': ['11'],
        'upper_arm_l': ['18'], 'upper_arm_r': ['19'], 'forearm_l': ['23'], 'forearm_r': ['25'], 'hand_l': ['27'], 'hand_r': ['28'],
        'pelvis': ['24'], 'thigh_l': ['30'], 'thigh_r': ['31'], 'shin_l': ['34'], 'shin_r': ['35'], 'foot_l': ['39'], 'foot_r': ['45'],
        'tail_base': ['20'], 'tail_1': ['22'], 'tail_2': ['21'], 'tail_3': ['26'], 'tail_tip': ['29'],
        'vine': ['32'], 'flower_a': ['33'], 'flower_b': ['36'], 'flower_c': ['42'],
    },
    'forest-wraith': {
        'hood': ['0'], 'face_shadow': ['3'], 'face_skull': ['4'], 'face_scream': ['5'], 'collar': ['6'], 'shoulder_l': ['7'], 'shoulder_r': ['8'],
        'torso': ['10'], 'arm_l': ['11'], 'arm_l_alt': ['12'], 'arm_r': ['13'], 'arm_r_alt': ['14'],
        'shroud_l': ['15'], 'shroud_c': ['18'], 'shroud_r': ['19'], 'spirit_tail_1': ['20'], 'spirit_tail_2': ['21'],
        'chain_a': ['16'], 'chain_b': ['22'], 'chain_c': ['23'], 'chain_drape': ['27'], 'chain_swag': ['30'], 'chain_hang': ['31'],
        'mist_a': ['17'], 'mist_b': ['26'],
    },
    'moss-golem': {
        'head': ['3'], 'pauldron_r': ['2'], 'pauldron_l': ['4'], 'torso': ['8'],
        'upper_arm_r': ['7'], 'upper_arm_l': ['9'], 'forearm_r': ['10'], 'forearm_l': ['11'], 'hand_r': ['14'], 'hand_l': ['15'],
        'thigh_r': ['5'], 'thigh_l': ['6'], 'shin_r': ['12'], 'shin_l': ['13'], 'foot_r': ['16'], 'foot_l': ['17'],
        'moss_1': ['20'], 'moss_2': ['21'], 'moss_3': ['22'], 'crystal_large': ['23'], 'crystal_medium': ['26'],
        'crystal_small_1': ['28'], 'crystal_small_2': ['30'], 'crystal_small_3': ['35'], 'rubble_1': ['18'], 'rubble_2': ['19'],
    },
    'hollow-king': {
        'helmet': ['3'], 'hood': ['8'], 'torso': ['5'], 'pauldron_l': ['6'], 'pauldron_r': ['7'],
        'cape_l': ['9'], 'cape_r': ['10'], 'banner_small': ['17'], 'banner': ['29'],
        'upper_arm_l': ['13'], 'forearm_l': ['18'], 'upper_arm_r': ['15'], 'forearm_r': ['19'],
        'thigh_l': ['26'], 'shin_l': ['27'], 'thigh_r': ['28'], 'boot_l': ['37'], 'boot_r': ['38'], 'boot_side': ['39'],
        'staff': ['22'], 'moss_1': ['23'], 'moss_2': ['24'], 'moss_3': ['25'],
        'crystal_large': ['33'], 'crystal_medium': ['34'], 'crystal_small': ['40'],
    },
}

PARTS.update({
    'crystal-golem': {
        'head': ['2'], 'pauldron_r': ['3'], 'pauldron_l': ['4'], 'torso': ['7'],
        'upper_arm_r': ['6'], 'upper_arm_l': ['8'], 'forearm_r': ['9'], 'forearm_l': ['10'], 'hand_r': ['13'], 'hand_l': ['14'],
        'thigh_r': ['11'], 'thigh_l': ['12'], 'shin_r': ['15'], 'shin_l': ['16'], 'foot_r': ['20'], 'foot_l': ['21'],
        'crystal_large': ['17'], 'crystal_medium': ['18'], 'crystal_small': ['19'], 'rubble_1': ['22'], 'rubble_2': ['23'], 'rubble_3': ['24'],
    },
    'shard-colossus': {
        'head': ['1'], 'crown_spikes': ['2'], 'pauldron_r': ['3'], 'pauldron_l': ['4'], 'torso': ['5'],
        'upper_arm_r': ['6'], 'upper_arm_l': ['7'], 'forearm_r': ['8'], 'forearm_l': ['9'], 'hand_r': ['15'], 'hand_l': ['16'],
        'thigh_r': ['10'], 'thigh_l': ['11'], 'shin_r': ['17'], 'shin_l': ['18'], 'foot_r': ['29'], 'foot_l': ['30'],
        'chest_crystal': ['12'], 'crystal_large': ['13'], 'crystal_medium': ['14'],
        'debris_1': ['19', '20', '21', '22'], 'debris_2': ['23', '24', '25'], 'debris_3': ['26', '27', '28', '31'],
    },
    'shardling': {
        'core': ['1'], 'shell_1': ['2'], 'shell_2a': ['3'], 'shell_2b': ['4'], 'shell_3': ['6'],
        'ring_1': ['9', '10', '17', '18'], 'ring_2': ['11', '12', '13', '19', '20'], 'ring_3': ['14'],
        'spike_large': ['21'], 'spike_medium': ['22'], 'spike_small': ['25'],
        'aura_1': ['23'], 'aura_2': ['24'], 'trail_1': ['26'], 'trail_2': ['30'],
        'cluster_1': ['28', '31', '32', '33', '34', '35'], 'cluster_2': ['29', '36', '37', '38', '39', '40'],
    },
    'crystal-elemental': {
        'core': ['1'], 'ring_large': ['2'], 'ring_medium': ['4'], 'ring_small': ['5'],
        'orbit_1': ['8'], 'orbit_2': ['9'], 'orbit_3': ['10'], 'orbit_4': ['11'],
        'arm_l': ['12'], 'arm_r': ['13'], 'tail_1': ['14'], 'tail_2': ['16'],
        'crystal_large': ['18'], 'crystal_medium': ['21'], 'crystal_small': ['22'],
        'aura_1': ['19'], 'aura_2': ['23'], 'aura_3': ['20'],
    },
    'prism-serpent': {
        'head': ['2'], 'jaw': ['4'], 'neck': ['3'], 'seg_1': ['6'], 'seg_2': ['7'], 'seg_3': ['8'], 'seg_4': ['9'],
        'tail_base': ['10'], 'tail_mid': ['11'], 'tail_tip': ['12'],
        'fin_head_l': ['13'], 'fin_head_r': ['15'], 'fin_back_1': ['16'], 'fin_back_2': ['17'], 'fin_tail': ['18'],
        'horn_l': ['19'], 'horn_r': ['20'], 'blade_small': ['21'], 'blade_large': ['22'],
    },
    'geode-beast': {
        'head': ['3'], 'jaw': ['5'], 'neck_fur': ['4'], 'horn_big_l': ['1'], 'horn_big_r': ['2'], 'horn_small_l': ['6'], 'horn_small_r': ['7'],
        'torso': ['8'], 'chest_plate': ['9'],
        'upper_front_l': ['10'], 'upper_front_r': ['11'], 'upper_rear_l': ['12'], 'upper_rear_r': ['13'],
        'lower_front_l': ['14'], 'lower_front_r': ['15'], 'lower_rear_l': ['16'], 'lower_rear_r': ['17'],
        'paw_front_l': ['23'], 'paw_front_r': ['24'], 'paw_rear_l': ['25'], 'paw_rear_r': ['26'],
        'tail_base': ['27'], 'tail_mid': ['28'], 'tail_tip': ['19'], 'cluster_large': ['20'], 'cluster_small': ['29'],
    },
})


def erase_plates(name, arr):
    """Removes label plates; holes fully enclosed by art are healed from the nearest art pixels."""
    h, w = arr.shape[:2]
    rgb = arr[:, :, :3].astype(int)
    opaque = arr[:, :, 3] > 200
    if name in PLATE_FILL:
        fill = np.array(PLATE_FILL[name])
    else:
        dark = opaque & (rgb.sum(axis=2) < 230)
        fill = np.array(Counter(map(tuple, (rgb // 3)[dark])).most_common(1)[0][0]) * 3 + 1
    flat = (np.abs(rgb - fill).max(axis=2) <= 8) & opaque
    closed = ndi.binary_closing(flat, structure=np.ones((3, 3)), iterations=3)
    closed = ndi.binary_opening(closed, structure=np.ones((3, 3)), iterations=2)
    lab, _ = ndi.label(closed, structure=np.ones((3, 3)))
    plates = np.zeros((h, w), bool)
    banner = np.zeros((h, w), bool)
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        ys, xs = sl
        bh, bw = ys.stop - ys.start, xs.stop - xs.start
        area = int((lab[sl] == i).sum())
        rect = area / (bw * bh)
        if area < 120 or bw < 14 or bh < 7:
            continue
        if ys.start < 45 and bw > 150 and rect > 0.3:
            banner[0 : ys.stop + 14, max(0, xs.start - 60) : min(w, xs.stop + 60)] = True
        elif bh <= 26 and rect >= 0.72 and bw <= 150:
            plates[max(0, ys.start - 4) : ys.stop + 4, max(0, xs.start - 5) : xs.stop + 5] = True
    for x0, y0, x1, y1 in NO_PLATE.get(name, []):
        plates[y0:y1, x0:x1] = False
    for x0, y0, x1, y1 in EXTRA_CLEAR.get(name, []):
        plates[y0:y1, x0:x1] = True
    out = arr.copy()
    keep = opaque & ~plates
    _, (iy, ix) = ndi.distance_transform_edt(~keep, return_indices=True)
    ys, xs = np.nonzero(plates & (arr[:, :, 3] > 0))
    reach = 26
    for y, x in zip(ys, xs):
        enclosed = 0
        for line in (keep[y, max(0, x - reach) : x], keep[y, x + 1 : x + 1 + reach][::-1], keep[max(0, y - reach) : y, x], keep[y + 1 : y + 1 + reach, x][::-1]):
            if line.any():
                enclosed += 1
        if enclosed == 4:
            out[y, x, :3] = arr[iy[y, x], ix[y, x], :3]
            out[y, x, 3] = 255
        else:
            out[y, x, 3] = 0
    out[banner, 3] = 0
    return out


def segment(arr):
    alpha = arr[:, :, 3]
    mask = alpha > 24
    grown = ndi.binary_dilation(mask, structure=np.ones((3, 3)), iterations=1)
    lab, _ = ndi.label(grown, structure=np.ones((3, 3)))
    comps = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        ys, xs = sl
        m = (lab[sl] == i) & mask[sl]
        area = int(m.sum())
        if area < 60:
            continue
        yy, xx = np.where(m)
        comps.append(
            dict(label=i, x0=int(xx.min() + xs.start), y0=int(yy.min() + ys.start), x1=int(xx.max() + xs.start + 1), y1=int(yy.max() + ys.start + 1), area=area)
        )
    comps.sort(key=lambda c: (c['y0'] // 50, c['x0']))
    for n, c in enumerate(comps):
        c['n'] = n
    return lab, comps


def key_background(arr, ref=None, tol=None, large=None, fringe=0, fringe_min=222):
    """Makes the page around a sheet transparent. Semi-transparent pages are composited onto white first, so the
    colour the artist saw is the one keyed. The page colour is the most common colour on the sheet, unless a sheet
    overrides it. Page-coloured regions that touch the edge or are large are removed; small highlights or shading
    inside a part survive. Sheets whose edge is already transparent are left alone."""
    border_alpha = np.concatenate([arr[0], arr[-1], arr[:, 0], arr[:, -1]])[:, 3]
    if border_alpha.mean() < 8:
        return arr
    alpha = arr[:, :, 3:4] / 255.0
    rgb = (arr[:, :, :3] * alpha + 255 * (1 - alpha)).astype(int)
    if ref is None:
        flat = rgb.reshape(-1, 3)
        bins, counts = np.unique(flat // 8, axis=0, return_counts=True)
        mode = bins[counts.argmax()]
        ref = np.median(flat[(flat // 8 == mode).all(axis=1)], axis=0)
        if ref.min() >= 170:
            tol, large = 20, 400
        elif ref.max() <= 110:
            tol, large = 30, 1500
        else:
            return arr
    page = np.abs(rgb - np.array(ref)).max(axis=2) <= tol
    lab, n = ndi.label(page)
    sizes = ndi.sum(page, lab, index=np.arange(1, n + 1))
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])).tolist()) - {0}
    drop = [i + 1 for i, size in enumerate(sizes) if size >= large or (i + 1) in edge]
    out = arr.copy()
    out[np.isin(lab, drop), 3] = 0
    for _ in range(fringe):
        solid = out[:, :, 3] > 0
        light = (out[:, :, :3].min(axis=2) >= fringe_min) & ((out[:, :, :3].max(axis=2).astype(int) - out[:, :, :3].min(axis=2)) <= 30)
        edge = solid & ~ndi.binary_erosion(solid, structure=np.ones((3, 3)))
        out[edge & light, 3] = 0
    return out


def load(name):
    arr = np.array(Image.open(SHEETS / f'{name}.png').convert('RGBA'))
    arr = key_background(arr, **BACKGROUND.get(name, {}))
    if name not in RAW_SHEETS:
        arr = erase_plates(name, arr)
    lab, comps = segment(arr)
    return arr, lab, comps


def cut(arr, lab, comps, spec):
    """Returns the RGBA crop for one part: the union of the listed components."""
    by_n = {c['n']: c for c in comps}
    pieces = []
    for item in spec:
        window = None
        if isinstance(item, str) and '@' in item:
            item, win = item.split('@')
            window = tuple(int(v) for v in win.split(','))
        c = by_n[int(item)]
        m = lab == c['label']
        m &= arr[:, :, 3] > 0
        if window:
            wm = np.zeros_like(m)
            wm[window[1] : window[3], window[0] : window[2]] = True
            m &= wm
        pieces.append(m)
    mask = np.logical_or.reduce(pieces)
    ys, xs = np.nonzero(mask)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    crop = arr[y0:y1, x0:x1].copy()
    crop[~mask[y0:y1, x0:x1], 3] = 0
    pad = 3
    padded = np.zeros((crop.shape[0] + pad * 2, crop.shape[1] + pad * 2, 4), np.uint8)
    padded[pad : pad + crop.shape[0], pad : pad + crop.shape[1]] = crop
    return Image.fromarray(padded)


def pack(images):
    """Shelf-packs named images into one atlas sheet. Returns (atlas, frames)."""
    order = sorted(images.items(), key=lambda kv: -kv[1].height)
    width = 1024
    x = y = row = 0
    placed = {}
    for key, img in order:
        if x + img.width + 2 > width:
            x, y, row = 0, y + row + 2, 0
        placed[key] = (x, y)
        x += img.width + 2
        row = max(row, img.height)
    height = y + row + 2
    atlas = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    frames = {}
    for key, (px, py) in placed.items():
        img = images[key]
        atlas.paste(img, (px, py))
        frames[key] = {
            'frame': {'x': px, 'y': py, 'w': img.width, 'h': img.height},
            'rotated': False,
            'trimmed': False,
            'spriteSourceSize': {'x': 0, 'y': 0, 'w': img.width, 'h': img.height},
            'sourceSize': {'w': img.width, 'h': img.height},
        }
    return atlas, frames


def annotate(name):
    from PIL import ImageDraw, ImageFont

    arr, lab, comps = load(name)
    scale = 2
    img = Image.fromarray(arr)
    bg = Image.new('RGBA', (img.width * scale, img.height * scale), (70, 70, 80, 255))
    bg.alpha_composite(img.resize((img.width * scale, img.height * scale), Image.LANCZOS))
    draw = ImageDraw.Draw(bg)
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
    for c in comps:
        draw.rectangle([c['x0'] * scale, c['y0'] * scale, c['x1'] * scale, c['y1'] * scale], outline=(255, 255, 0, 255))
        draw.text((c['x0'] * scale + 2, c['y0'] * scale + 1), str(c['n']), fill=(80, 255, 80, 255), font=font, stroke_width=2, stroke_fill=(0, 0, 0, 255))
    out = Path('/tmp') / f'{name}.numbered.png'
    bg.convert('RGB').save(out)
    print(out, len(comps), 'components')


GLOWS = {}


def glow(rgb, size):
    """A soft radial glow sprite, used where a sheet has no usable light effect."""
    yy, xx = np.mgrid[0:size, 0:size]
    r = np.hypot(xx - (size - 1) / 2, yy - (size - 1) / 2) / (size / 2)
    a = np.clip(1 - r, 0, 1) ** 1.6
    out = np.zeros((size, size, 4), np.uint8)
    out[:, :, :3] = rgb
    out[:, :, 3] = (a * 255).astype(np.uint8)
    return Image.fromarray(out)


def build(name):
    arr, lab, comps = load(name)
    images = {part: cut(arr, lab, comps, spec) for part, spec in PARTS[name].items()}
    for part, (rgb, size) in GLOWS.get(name, {}).items():
        images[part] = glow(rgb, size)
    atlas, frames = pack(images)
    OUT.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT / f'{name}.png', optimize=True)
    meta = {'frames': frames, 'meta': {'image': f'{name}.png', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1'}}
    (OUT / f'{name}.json').write_text(json.dumps(meta, separators=(',', ':')))
    print(name, len(images), 'parts', atlas.size)


def _load_specs():
    """Each file in art-src/specs/ describes one monster: MONSTER, PARTS and optional EXTRA_CLEAR, NO_PLATE, PLATE_FILL, BACKGROUND (dict of ref, tol, large for key_background)."""
    import importlib.util

    for path in sorted((ROOT / 'art-src' / 'specs').glob('*.py')):
        mod_spec = importlib.util.spec_from_file_location(path.stem, path)
        mod = importlib.util.module_from_spec(mod_spec)
        mod_spec.loader.exec_module(mod)
        PARTS[mod.MONSTER] = mod.PARTS
        if hasattr(mod, 'BACKGROUND'):
            BACKGROUND[mod.MONSTER] = mod.BACKGROUND
        if hasattr(mod, 'GLOWS'):
            GLOWS[mod.MONSTER] = mod.GLOWS
        if getattr(mod, 'RAW', False):
            RAW_SHEETS.add(mod.MONSTER)
        for attr in ('EXTRA_CLEAR', 'NO_PLATE', 'PLATE_FILL'):
            if hasattr(mod, attr):
                globals()[attr][mod.MONSTER] = getattr(mod, attr)


_load_specs()


if __name__ == '__main__':
    args = sys.argv[1:]
    if args and args[0] == '--annotate':
        for n in args[1:]:
            annotate(n)
    else:
        for n in args or list(PARTS):
            build(n)
