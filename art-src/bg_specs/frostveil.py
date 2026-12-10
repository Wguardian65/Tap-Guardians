REALM = 'frostveil'

PARTS = {
    'sky': dict(box=(462, 112, 800, 178), key=False, ext=['top', 'bottom']),
    'mountains': dict(box=(453, 199, 812, 262), clear=[(560, 246, 672, 266)]),
    'castle': dict(box=(5, 280, 258, 394)),
    'arches': dict(box=(320, 285, 816, 394)),
    'stairs': dict(box=(5, 404, 258, 498)),
    'fountain': dict(box=(258, 403, 415, 499)),
    'banners': dict(box=(452, 418, 588, 502)),
    'crystal_a': dict(box=(598, 418, 676, 496)),
    'crystal_b': dict(box=(678, 415, 746, 496)),
    'crystal_c': dict(box=(750, 430, 797, 486)),
    'snow': dict(box=(4, 536, 258, 580), ext=['top']),
    'mist': dict(box=(415, 524, 610, 588), min_area=200),
    'glow_floor': dict(box=(616, 535, 708, 584), min_area=200),
    'glow_beam': dict(box=(706, 525, 772, 584), min_area=200),
    'glow_orb': dict(box=(772, 530, 815, 580), min_area=100),
}

LAYERS = [
    dict(id='sky_up', frame='sky@top', x=360, y=-300, anchor='tc', stretch=(900, 420)),
    dict(id='sky', frame='sky', x=360, y=120, anchor='tc', w=900, motion=dict(type='bob', ax=26, ay=0, period=40)),
    dict(id='sky_down', kind='gradient', y0=290, y1=700, top='@sky:bottom', bottom='#8aa6c6'),
    dict(id='mountains', frame='mountains', x=360, y=700, w=860),
    dict(id='ground', kind='gradient', y0=690, y1=1300, top='@snow:top', bottom='#5c7ba0'),
    dict(id='mist_back_a', frame='mist', x=230, y=712, w=520, alpha=0.8, blend='screen', motion=dict(type='bob', ax=46, ay=0, period=22)),
    dict(id='mist_back_b', frame='mist', x=520, y=724, w=480, alpha=0.7, blend='screen', flip=True, motion=dict(type='bob', ax=40, ay=0, period=26, phase=2)),
    dict(id='castle', frame='castle', x=420, y=744, w=400),
    dict(id='arches', frame='arches', x=360, y=782, w=860),
    dict(id='stairs_l', frame='stairs', x=118, y=830, w=300),
    dict(id='stairs_r', frame='stairs', x=604, y=840, w=280, flip=True),
    dict(id='crystal_l', frame='crystal_a', x=70, y=880, w=140, motion=dict(type='pulse', min=0.85, max=1.0, period=4)),
    dict(id='crystal_r', frame='crystal_b', x=650, y=890, w=130),
    dict(id='snow', frame='snow', x=360, y=960, w=840),
    dict(id='glow_l', frame='glow_floor', x=130, y=842, w=200, alpha=0.7, blend='add', animOnly=True, motion=dict(type='pulse', min=0.35, max=0.85, period=5)),
    dict(id='glow_r', frame='glow_floor', x=600, y=852, w=200, alpha=0.7, blend='add', animOnly=True, motion=dict(type='pulse', min=0.35, max=0.85, period=6, phase=1.5)),
    dict(id='mist_front', frame='mist', x=360, y=1000, w=900, alpha=0.5, blend='screen', front=True, animOnly=True, motion=dict(type='bob', ax=70, ay=0, period=30)),
]

PERCHES = [
    dict(layer='stairs_l', x=130, y=812, size=0.95, face=1),
    dict(layer='stairs_r', x=592, y=822, size=0.95, face=-1),
    dict(layer=None, x=110, y=900, size=1.0, face=1),
    dict(layer=None, x=612, y=905, size=1.0, face=-1),
    dict(layer='arches', x=250, y=780, size=0.8, face=1),
    dict(layer='arches', x=470, y=780, size=0.8, face=-1),
]
