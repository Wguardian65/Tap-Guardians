import math

from layout_core import Layout, layout


def _centre(L, img, pivot_pt, pivot, scale=1.0):
    """Centre of `img` so that its pivot lands on pivot_pt."""
    w, h = L.size[img]
    return (pivot_pt[0] - (pivot[0] - 0.5) * w * scale, pivot_pt[1] - (pivot[1] - 0.5) * h * scale)


@layout
def void_stalker():
    L = Layout('void-stalker', unit=1.45)
    L.add('hip', None, at=(0, -100), idle={'y': 2.5, 'moveSpeed': 1.6})
    tail_pivot = (20, -125)
    L.add('tail', 'tail', at=_centre(L, 'tail', tail_pivot, (0.03, 0.55)), pivot=(0.03, 0.55), parent='hip', rot=-0.55,
          idle={'rot': 0.07, 'rotSpeed': 1.4, 'phase': 0.4})
    L.add('tail_flame', 'tail_flame', at=(tail_pivot[0] + 122 + 36, tail_pivot[1] - 4), pivot=(0.08, 0.6), parent='tail', rot=-0.35,
          idle={'rot': 0.1, 'rotSpeed': 1.8, 'phase': 1.0})
    L.add('mane', 'mane', at=(0, -192), parent='hip', scale=1.3, idle={'rot': 0.012, 'rotSpeed': 1.3, 'sx': 0.012, 'scaleSpeed': 1.5})
    L.add('rear_legs_l', 'rear_legs_l', at=_centre(L, 'rear_legs_l', (-70, -92), (0.5, 0.1)), pivot=(0.5, 0.1), parent='hip',
          idle={'rot': 0.014, 'rotSpeed': 1.5})
    L.add('rear_legs_r', 'rear_legs_r', at=_centre(L, 'rear_legs_r', (70, -92), (0.5, 0.1)), pivot=(0.5, 0.1), parent='hip',
          idle={'rot': 0.014, 'rotSpeed': 1.5, 'phase': math.pi})
    L.add('pelvis', 'pelvis', at=(0, -104), pivot=(0.5, 0.3), parent='hip', idle={'sy': 0.01, 'scaleSpeed': 1.5})
    for side, sx, ph in (('l', -1, 0.0), ('r', 1, math.pi)):
        L.add(f'upper_front_{side}', f'upper_front_{side}', at=(sx * 54, -66), pivot=(0.5, 0.1), parent='hip',
              idle={'rot': 0.025, 'rotSpeed': 1.5, 'phase': ph})
        L.add(f'paw_front_{side}', f'paw_front_{side}', at=(sx * 54, -26), pivot=(0.5, 0.1), parent=f'upper_front_{side}', scale=1.15,
              idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': ph + 1.0})
    L.add('torso', 'torso', at=(0, -146), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.014, 'sx': 0.008, 'scaleSpeed': 1.6})
    L.add('head', 'head', at=(0, -222), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.2, 'y': 1.5, 'moveSpeed': 1.6})
    L.add('wisp_a', 'wisp_a', at=(-88, -205), pivot=(0.9, 0.7), parent='torso', rot=0.1, idle={'rot': 0.07, 'rotSpeed': 1.8})
    L.add('wisp_b', 'wisp_b', at=(86, -190), pivot=(0.1, 0.7), parent='torso', rot=-0.1, flip=True, scale=0.8, idle={'rot': 0.06, 'rotSpeed': 1.5, 'phase': 1.4})
    return L, L.finish(height=406, width=441, center=(0, -140), radius=(91, 101))
