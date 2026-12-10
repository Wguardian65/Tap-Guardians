import math

from layout_core import Layout, layout


@layout
def mimic_chest():
    L = Layout('mimic-chest', unit=5.2)
    w = {k: v for k, v in L.size.items()}
    cw, ch = w['chest']
    _, lh = w['teeth_lower']
    _, uh = w['teeth_upper']
    _, lidh = w['lid']
    _, leg_h = w['leg_l']

    lower_c = -ch - lh / 2 + 8
    upper_c = lower_c - lh / 2 + 5 - uh / 2
    lid_c = upper_c - uh / 2 - lidh / 2 + 9
    hinge = (-cw / 2 + 3, lid_c + lidh / 2 - 3)

    L.add('hip', None, at=(0, 0), idle={'y': 0.25, 'moveSpeed': 1.5})
    L.add('glow', 'fx', at=(0, -12), parent='hip', alpha=0.5, add=True, flash=False, scale=1.2,
          idle={'alpha': 0.25, 'alphaSpeed': 2.2, 'sx': 0.05, 'sy': 0.08, 'scaleSpeed': 2.2})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'leg_{side}', f'leg_{side}', at=(sx * (cw / 2 + 1), -leg_h / 2 + 1), pivot=(0.5, 0.15), parent='hip',
              idle={'rot': 0.02, 'rotSpeed': 1.6, 'phase': 0 if side == 'l' else math.pi})
    L.add('chest', 'chest', at=(0, -ch / 2), parent='hip', idle={'sy': 0.01, 'sx': 0.006, 'scaleSpeed': 1.8})
    L.add('lock', 'lock', at=(0, -ch / 2 - 1), parent='hip', scale=0.6, idle={'rot': 0.03, 'rotSpeed': 2.2})
    L.add('teeth_lower', 'teeth_lower', at=(0, lower_c), parent='hip', idle={'y': 0.12, 'moveSpeed': 1.9, 'phase': 0.8})
    L.add('lid_hinge', None, at=hinge, parent='hip', rot=-0.1, idle={'rot': 0.03, 'rotSpeed': 1.5})
    L.add('lid', 'lid', at=(0, lid_c), pivot=(0.5, 0.5), parent='lid_hinge')
    L.add('teeth_upper', 'teeth_upper', at=(0, upper_c), parent='lid_hinge', idle={'y': 0.1, 'moveSpeed': 1.9})
    L.add('tongue', 'tongue', at=(-6, lower_c + 6), pivot=(0.12, 0.4), parent='hip',
          idle={'rot': 0.07, 'rotSpeed': 2.0, 'sx': 0.04, 'sy': 0.06, 'scaleSpeed': 2.4})
    return L, L.finish(height=291, width=374, center=(0, -28), radius=(18, 18))
