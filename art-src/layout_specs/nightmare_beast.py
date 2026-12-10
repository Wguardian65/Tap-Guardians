import math

from layout_core import Layout, layout


def _centre(L, img, pivot_pt, pivot, scale=1.0):
    """Centre of `img` so that its pivot lands on pivot_pt."""
    w, h = L.size[img]
    return (pivot_pt[0] - (pivot[0] - 0.5) * w * scale, pivot_pt[1] - (pivot[1] - 0.5) * h * scale)


@layout
def nightmare_beast():
    L = Layout('nightmare-beast', unit=1.5)
    L.add('hip', None, at=(0, -100), idle={'y': 2.5, 'moveSpeed': 1.6})
    L.add('tail_wisp', 'tail_wisp', at=_centre(L, 'tail_wisp', (36, -100), (0.03, 0.6)), pivot=(0.03, 0.6), parent='hip', rot=-0.5,
          idle={'rot': 0.07, 'rotSpeed': 1.3, 'phase': 0.3})
    L.add('tail_flame', 'tail_flame', at=_centre(L, 'tail_flame', (-36, -96), (0.97, 0.6)), pivot=(0.97, 0.6), parent='hip', rot=0.55, flip=True,
          idle={'rot': 0.09, 'rotSpeed': 1.6, 'phase': 1.5})
    for side, sx, ph in (('l', -1, 0.0), ('r', 1, math.pi)):
        L.add(f'hind_{side}', f'hind_{side}', at=_centre(L, f'hind_{side}', (sx * 42, -86), (0.5, 0.1), 1.1), pivot=(0.5, 0.1), parent='hip', scale=1.1,
              idle={'rot': 0.015, 'rotSpeed': 1.5, 'phase': ph})
    L.add('rump', 'rump', at=(0, -100), pivot=(0.5, 0.3), parent='hip', scale=1.25, idle={'sy': 0.012, 'scaleSpeed': 1.4})
    L.add('fur_l', 'fur_l', at=_centre(L, 'fur_l', (-62, -140), (0.8, 0.9)), pivot=(0.8, 0.9), parent='hip', idle={'rot': 0.05, 'rotSpeed': 1.7})
    L.add('fur_r', 'fur_r', at=_centre(L, 'fur_r', (62, -140), (0.2, 0.9)), pivot=(0.2, 0.9), parent='hip', idle={'rot': 0.05, 'rotSpeed': 1.7, 'phase': 1.4})
    L.add('torso', 'torso', at=(0, -120), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.014, 'sx': 0.008, 'scaleSpeed': 1.6})
    for side, sx, ph in (('l', -1, 0.0), ('r', 1, math.pi)):
        L.add(f'foreleg_{side}', f'foreleg_{side}', at=_centre(L, f'foreleg_{side}', (sx * 70, -146), (0.5, 0.1), 1.35), pivot=(0.5, 0.1), parent='torso', scale=1.35,
              idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': ph})
    L.add('mane', 'mane', at=(0, -212), pivot=(0.5, 0.8), parent='torso', scale=1.5, idle={'rot': 0.03, 'rotSpeed': 1.4, 'sy': 0.02, 'scaleSpeed': 1.6})
    L.add('head', 'head', at=(0, -172), pivot=(0.5, 0.85), parent='torso', scale=1.12, idle={'rot': 0.03, 'rotSpeed': 1.2, 'y': 1.5, 'moveSpeed': 1.7})
    eyes = (('eye_a', -66, -176, 0.8), ('eye_d', 66, -176, 0.8), ('eye_c', -38, -214, 0.7), ('eye_b', 40, -214, 0.7), ('eye_big', 0, -140, 0.0))
    for i, (img, x, y, sc) in enumerate(eyes[:4]):
        L.add(f'eye_{i}', img, at=(x, y), parent='torso', scale=sc, flash=False,
              idle={'alpha': 0.3, 'alphaSpeed': 2.2 + 0.4 * i, 'sx': 0.08, 'sy': 0.08, 'scaleSpeed': 2.2, 'phase': i * 1.3})
    return L, L.finish(height=388, width=426, center=(0, -129), radius=(85, 93))
