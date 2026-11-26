import os
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

REALM = 'celestial-citadel'


def _cleaned_sheet():
    """The sheet's page is a translucent cream panel (alpha ~70-150) while the art itself is opaque, which the
    generic keyer does not handle; remap alpha so the panel haze disappears and only the art remains."""
    src = Path(__file__).resolve().parent.parent / 'bg-sheets' / 'celestial-citadel.png'
    arr = np.array(Image.open(src).convert('RGBA')).astype(float)
    a = np.clip((arr[:, :, 3] - 175) / 65.0, 0, 1)
    arr[:, :, 3] = a * 255
    out = Path(tempfile.gettempdir()) / 'celestial-citadel-keyed.png'
    tmp = out.with_suffix(f'.{os.getpid()}.png')
    Image.fromarray(arr.astype(np.uint8)).save(tmp)
    os.replace(tmp, out)
    return str(out)


SHEET = _cleaned_sheet()

PARTS = {
    'sky': dict(box=(10, 252, 199, 315), key=False, ext=['top', 'bottom']),
    'citadel': dict(box=(205, 240, 365, 315)),
    'terrace_a': dict(box=(361, 246, 445, 318), clear=[(426, 285, 446, 320)]),
    'terrace_b': dict(box=(443, 247, 507, 277)),
    'terrace_c': dict(box=(481, 260, 538, 318), clear=[(478, 258, 508, 270)]),
    'terrace_d': dict(box=(424, 279, 480, 315)),
    'bridge_a': dict(box=(538, 250, 655, 284)),
    'bridge_b': dict(box=(542, 286, 652, 315)),
    'cloud_a': dict(box=(8, 333, 106, 362), clear=[(8, 356, 106, 362)]),
    'cloud_b': dict(box=(108, 333, 220, 361)),
    'cloud_c': dict(box=(8, 355, 235, 384), clear=[(8, 355, 235, 364)]),
    'floor': dict(box=(376, 333, 644, 387), clear=[(414, 388, 470, 402)]),
    'brazier_a': dict(box=(4, 400, 56, 470)),
    'brazier_b': dict(box=(76, 405, 116, 470)),
    'banner_a': dict(box=(122, 406, 153, 466)),
    'banner_b': dict(box=(158, 408, 192, 463)),
    'drape': dict(box=(204, 408, 260, 468)),
    'halo': dict(box=(262, 402, 388, 466), min_area=100),
    'light': dict(box=(402, 405, 522, 466), min_area=200),
    'sparkle': dict(box=(534, 405, 575, 472), min_area=20),
}

LAYERS = [
    dict(id='sky_up', frame='sky@top', x=360, y=-300, anchor='tc', stretch=(1100, 540)),
    dict(id='sky', frame='sky', x=360, y=235, anchor='tc', w=1100, motion=dict(type='bob', ax=20, ay=0, period=48)),
    dict(id='sky_down', kind='gradient', y0=600, y1=700, top='@sky:bottom', bottom='#b9b4e4'),
    dict(id='sky_down2', kind='gradient', y0=700, y1=910, top='#b9b4e4', bottom='#aaa5dc'),
    dict(id='halo', frame='halo', x=360, y=640, w=600, alpha=0.22, blend='add', animOnly=True, motion=dict(type='pulse', min=0.1, max=0.3, period=8)),
    dict(id='cloud_top_a', frame='cloud_c', x=180, y=268, w=480, alpha=0.9, motion=dict(type='bob', ax=26, ay=0, period=52)),
    dict(id='cloud_top_b', frame='cloud_c', x=600, y=252, w=480, alpha=0.9, flip=True, motion=dict(type='bob', ax=30, ay=0, period=46, phase=2)),
    dict(id='cloud_horizon_a', frame='cloud_c', x=190, y=640, w=600, alpha=0.95, motion=dict(type='bob', ax=30, ay=0, period=55)),
    dict(id='cloud_horizon_b', frame='cloud_c', x=570, y=632, w=600, alpha=0.95, flip=True, motion=dict(type='bob', ax=26, ay=0, period=44, phase=3)),
    dict(id='cloud_horizon_c', frame='cloud_c', x=360, y=665, w=620, alpha=0.95, motion=dict(type='bob', ax=22, ay=0, period=38, phase=6)),
    dict(id='cloud_far_a', frame='cloud_c', x=120, y=700, w=480, alpha=0.95, flip=True, motion=dict(type='bob', ax=28, ay=0, period=47, phase=1)),
    dict(id='cloud_far_b', frame='cloud_c', x=600, y=690, w=560, alpha=0.95, motion=dict(type='bob', ax=24, ay=0, period=58, phase=4)),
    dict(id='citadel', frame='citadel', x=360, y=745, w=500),
    dict(id='cloud_mid_a', frame='cloud_a', x=230, y=815, w=520, motion=dict(type='bob', ax=34, ay=0, period=50, phase=1)),
    dict(id='cloud_mid_b', frame='cloud_b', x=560, y=820, w=480, flip=True, motion=dict(type='bob', ax=30, ay=0, period=42, phase=5)),
    dict(id='terrace_t', frame='terrace_b', x=480, y=770, w=170, motion=dict(type='bob', ay=8, period=4.8, phase=1)),
    dict(id='terrace_s', frame='terrace_d', x=245, y=790, w=150, motion=dict(type='bob', ay=11, period=7.5, phase=4)),
    dict(id='terrace_l', frame='terrace_a', x=170, y=880, w=230, motion=dict(type='bob', ay=9, period=6.5)),
    dict(id='terrace_r', frame='terrace_c', x=590, y=850, w=190, motion=dict(type='bob', ay=7, period=5.5, phase=2)),
    dict(id='floor_gap', kind='gradient', y0=890, y1=1300, top='#aaa5dc', bottom='#6d62a4'),
    dict(id='floor', frame='floor', x=360, y=995, w=860),
    dict(id='brazier_l', frame='brazier_a', x=40, y=905, w=100, motion=dict(type='pulse', min=0.85, max=1.0, period=3.5)),
    dict(id='brazier_r', frame='brazier_a', x=682, y=905, w=100, flip=True, motion=dict(type='pulse', min=0.85, max=1.0, period=4.2, phase=1.5)),
    dict(id='light', frame='light', x=360, y=700, w=720, alpha=0.3, blend='screen', animOnly=True, motion=dict(type='pulse', min=0.12, max=0.4, period=9, phase=2)),
]

PERCHES = [
    dict(layer=None, x=125, y=912, size=1.0, face=1),
    dict(layer=None, x=600, y=915, size=1.0, face=-1),
    dict(layer='terrace_l', x=100, y=752, size=0.85, face=1),
    dict(layer='terrace_r', x=618, y=737, size=0.85, face=-1),
    dict(layer='terrace_s', x=245, y=718, size=0.7, face=1),
    dict(layer='terrace_t', x=482, y=716, size=0.7, face=-1),
]
