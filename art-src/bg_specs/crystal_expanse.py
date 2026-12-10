import tempfile
from pathlib import Path

from PIL import Image

REALM = 'crystal-expanse'

# The sheet has a transparent outer edge, which makes slice.key_background skip keying. Flatten it onto white
# so the pale panel interiors are removed like on the opaque sheets.
_SRC = Path(__file__).resolve().parent.parent / 'bg-sheets' / 'crystal-expanse.png'
SHEET = str(Path(tempfile.gettempdir()) / 'crystal-expanse-flat.png')
_im = Image.open(_SRC).convert('RGBA')
_flat = Image.new('RGBA', _im.size, (255, 255, 255, 255))
_flat.alpha_composite(_im)
_flat.save(SHEET)

PARTS = {
    'sky': dict(box=(12, 276, 160, 318), key=False, ext=['top', 'bottom']),
    'clouds': dict(box=(488, 354, 650, 396), min_area=100),
    'isle_a': dict(box=(339, 270, 372, 314), clear=[(339, 270, 372, 273)]),
    'isle_b': dict(box=(331, 297, 356, 316)),
    'isle_c': dict(box=(368, 286, 423, 324)),
    'isle_d': dict(box=(405, 268, 429, 289), clear=[(405, 268, 429, 273)]),
    'isle_f': dict(box=(430, 272, 475, 320), clear=[(430, 272, 475, 273)]),
    'back_a': dict(box=(175, 286, 208, 314)),
    'back_c': dict(box=(246, 282, 270, 301)),
    'back_d': dict(box=(270, 274, 293, 296)),
    'back_e': dict(box=(288, 278, 322, 316)),
    'spire_a': dict(box=(478, 266, 522, 326), clear=[(478, 266, 522, 273)]),
    'spire_b': dict(box=(522, 268, 542, 324), clear=[(522, 268, 542, 273)]),
    'spire_c': dict(box=(594, 266, 612, 324), clear=[(594, 266, 612, 273)]),
    'arch_tall': dict(box=(611, 270, 652, 326), clear=[(611, 270, 652, 273)]),
    'bridge_small': dict(box=(44, 370, 114, 396)),
    'fcrys_big': dict(box=(322, 350, 408, 398), clear=[(372, 350, 410, 378)]),
    'fcrys_island': dict(box=(372, 355, 430, 379)),
    'ribbons': dict(box=(12, 427, 160, 472), min_area=60),
    'sparkles': dict(box=(174, 424, 308, 466), min_area=8),
}

LAYERS = [
    dict(id='sky_up', frame='sky@top', x=360, y=-300, anchor='tc', stretch=(1100, 490)),
    dict(id='sky', frame='sky', x=360, y=190, anchor='tc', w=1100, motion=dict(type='bob', ax=24, ay=0, period=45)),
    dict(id='sky_down', kind='gradient', y0=190 + 310, y1=900, top='@sky:bottom', bottom='#aeb4ea'),
    dict(id='ribbon', frame='ribbons', x=360, y=560, anchor='c', w=700, alpha=0.45, blend='screen', animOnly=True,
         motion=[dict(type='bob', ax=30, ay=8, period=24), dict(type='pulse', min=0.3, max=0.8, period=14)]),
    dict(id='cloud_far_a', frame='clouds', x=100, y=590, w=460, alpha=0.9, motion=dict(type='bob', ax=26, ay=0, period=44)),
    dict(id='cloud_far_b', frame='clouds', x=630, y=585, w=450, alpha=0.9, flip=True, motion=dict(type='bob', ax=24, ay=0, period=52, phase=2)),
    dict(id='cloud_far_c', frame='clouds', x=370, y=575, w=400, alpha=0.9, motion=dict(type='bob', ax=30, ay=0, period=48, phase=4)),
    dict(id='back_c', frame='back_c', x=250, y=430, w=90, alpha=0.75, motion=dict(type='bob', ax=0, ay=6, period=8, phase=1)),
    dict(id='back_d', frame='back_d', x=500, y=400, w=90, alpha=0.75, motion=dict(type='bob', ax=0, ay=6, period=7, phase=4)),
    dict(id='back_a', frame='back_a', x=95, y=500, w=130, alpha=0.85, motion=dict(type='bob', ax=0, ay=8, period=7)),
    dict(id='back_e', frame='back_e', x=615, y=470, w=150, alpha=0.85, motion=dict(type='bob', ax=0, ay=8, period=6, phase=2)),
    dict(id='isle_d', frame='isle_d', x=110, y=610, w=80, motion=dict(type='bob', ax=0, ay=7, period=5.5, phase=2)),
    dict(id='isle_b', frame='isle_b', x=650, y=600, w=90, motion=dict(type='bob', ax=0, ay=7, period=6.5, phase=4)),
    dict(id='spire_l', frame='spire_a', x=75, y=840, w=210),
    dict(id='spire_l2', frame='spire_b', x=215, y=830, w=90),
    dict(id='arch_r', frame='arch_tall', x=625, y=830, w=190),
    dict(id='spire_r', frame='spire_c', x=520, y=830, w=80),
    dict(id='cloud_mid_a', frame='clouds', x=330, y=850, w=560, alpha=0.95, motion=dict(type='bob', ax=34, ay=0, period=36, phase=3)),
    dict(id='cloud_mid_b', frame='clouds', x=640, y=860, w=460, alpha=0.95, flip=True, motion=dict(type='bob', ax=30, ay=0, period=42, phase=1)),
    dict(id='cloud_mid_c', frame='clouds', x=60, y=870, w=460, alpha=0.95, motion=dict(type='bob', ax=30, ay=0, period=40, phase=5)),
    dict(id='isle_a', frame='isle_a', x=110, y=830, w=115, motion=dict(type='bob', ax=0, ay=8, period=5)),
    dict(id='isle_c', frame='isle_c', x=235, y=860, w=170, motion=dict(type='bob', ax=0, ay=12, period=7, phase=3)),
    dict(id='isle_f', frame='isle_f', x=565, y=850, w=140, motion=dict(type='bob', ax=0, ay=10, period=6, phase=1)),
    dict(id='bridge', frame='bridge_small', x=445, y=790, w=190, motion=dict(type='bob', ax=0, ay=7, period=8, phase=5)),
    dict(id='ground', kind='gradient', y0=900, y1=1300, top='#aeb4ea', bottom='#8d86cf'),
    dict(id='cloud_ground_a', frame='clouds', x=200, y=990, w=600, motion=dict(type='bob', ax=30, ay=0, period=38, phase=1)),
    dict(id='cloud_ground_b', frame='clouds', x=560, y=1000, w=600, flip=True, motion=dict(type='bob', ax=30, ay=0, period=44, phase=4)),
    dict(id='cloud_ground_c', frame='clouds', x=360, y=1120, w=800, alpha=0.9, motion=dict(type='bob', ax=30, ay=0, period=48)),
    dict(id='fcrys_l', frame='fcrys_big', x=110, y=945, w=200, motion=dict(type='bob', ax=0, ay=7, period=6, phase=2)),
    dict(id='fcrys_r', frame='fcrys_island', x=620, y=940, w=170, flip=True, motion=dict(type='bob', ax=0, ay=7, period=7)),
    dict(id='sparkle_a', frame='sparkles', x=240, y=560, anchor='c', w=380, alpha=0.7, animOnly=True,
         motion=dict(type='pulse', min=0.2, max=1.0, period=5)),
    dict(id='sparkle_b', frame='sparkles', x=500, y=760, anchor='c', w=380, alpha=0.7, flip=True, animOnly=True,
         motion=dict(type='pulse', min=0.2, max=1.0, period=6, phase=2.5)),
    dict(id='mist_front', frame='clouds', x=360, y=1040, w=900, alpha=0.5, blend='screen', front=True, animOnly=True,
         motion=dict(type='bob', ax=50, ay=0, period=32)),
]

PERCHES = [
    dict(layer='fcrys_l', x=160, y=915, size=1.0, face=1),
    dict(layer='fcrys_r', x=620, y=910, size=1.0, face=-1),
    dict(layer='isle_c', x=235, y=790, size=0.85, face=1),
    dict(layer='isle_f', x=565, y=765, size=0.85, face=-1),
    dict(layer='isle_a', x=110, y=730, size=0.7, face=1),
    dict(layer='bridge', x=445, y=745, size=0.7, face=-1),
]
