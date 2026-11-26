import math

from layout_core import Layout, layout


def _centre(L, img, pivot_pt, pivot, scale=1.0):
    """Centre of `img` so that its pivot lands on pivot_pt."""
    w, h = L.size[img]
    return (pivot_pt[0] - (pivot[0] - 0.5) * w * scale, pivot_pt[1] - (pivot[1] - 0.5) * h * scale)


@layout
def rift_demon():
    L = Layout('rift-demon', unit=1.4, hover=6)
    L.add('hip', None, at=(0, -125), idle={'y': 2.5, 'moveSpeed': 1.5})
    L.add('wing_l', 'wing_l', at=_centre(L, 'wing_l', (-24, -215), (0.62, 0.06), 1.3), pivot=(0.62, 0.06), parent='hip', scale=1.3,
          idle={'rot': 0.045, 'rotSpeed': 1.2, 'sy': 0.012, 'scaleSpeed': 1.2})
    L.add('wing_r', 'wing_r', at=_centre(L, 'wing_r', (24, -215), (0.36, 0.06), 1.3), pivot=(0.36, 0.06), parent='hip', scale=1.3,
          idle={'rot': 0.045, 'rotSpeed': 1.2, 'phase': 0.5, 'sy': 0.012, 'scaleSpeed': 1.2})
    L.add('leg_l', 'leg_l', at=_centre(L, 'leg_l', (-29, -127), (0.5, 0.06)), pivot=(0.5, 0.06), parent='hip',
          idle={'rot': 0.014, 'rotSpeed': 1.5})
    L.add('thigh_r', 'thigh_r', at=_centre(L, 'thigh_r', (29, -127), (0.5, 0.05), 1.2), pivot=(0.5, 0.05), parent='hip', scale=1.2,
          idle={'rot': 0.014, 'rotSpeed': 1.5, 'phase': math.pi})
    L.add('shin_r', 'shin_r', at=_centre(L, 'shin_r', (29, -69), (0.5, 0.05), 1.2), pivot=(0.5, 0.05), parent='hip', scale=1.2)
    L.add('back_plate', 'back_plate', at=(0, -196), parent='hip', scale=1.25, idle={'rot': 0.012, 'rotSpeed': 1.3})
    L.add('torso', 'torso', at=(0, -160), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.6})
    L.add('head', 'head', at=(0, -248), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.6})
    for side, sx, ph in (('l', -1, 0.0), ('r', 1, 1.0)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 66, -178), pivot=(0.5, 0.15), parent='torso',
              idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': ph})
        L.add(f'forearm_{side}', 'forearm_l', at=(sx * 70, -104), pivot=(0.5, 0.12), parent=f'upper_arm_{side}', scale=1.12, flip=(side == 'r'),
              idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': ph + 1.0})
    L.add('axe', 'axe', at=_centre(L, 'axe', (74, -84), (0.45, 0.5), 0.6), pivot=(0.45, 0.5), parent='forearm_r', scale=0.6, rot=-1.88,
          idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 1.6})
    L.add('crystal', 'crystal', at=(-84, -60), parent='torso', scale=0.9, flash=False,
          idle={'y': 5, 'moveSpeed': 1.8, 'alpha': 0.2, 'alphaSpeed': 2.4, 'rot': 0.08, 'rotSpeed': 1.6})
    return L, L.finish(height=410, width=384, center=(0, -146), radius=(82, 105))
