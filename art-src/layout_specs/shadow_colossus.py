import math

from layout_core import Layout, layout


def _centre(L, img, pivot_pt, pivot, scale=1.0):
    """Centre of `img` so that its pivot lands on pivot_pt."""
    w, h = L.size[img]
    return (pivot_pt[0] - (pivot[0] - 0.5) * w * scale, pivot_pt[1] - (pivot[1] - 0.5) * h * scale)


@layout
def shadow_colossus():
    L = Layout('shadow-colossus', unit=1.3)
    L.add('hip', None, at=(0, -100), idle={'y': 2.5, 'moveSpeed': 1.4})
    for side, sx, ph in (('l', -1, 0.0), ('r', 1, math.pi)):
        L.add(f'thigh_{side}', f'leg_{side}', at=_centre(L, f'leg_{side}', (sx * 44, -108), (0.5, 0.08)), pivot=(0.5, 0.08), parent='hip',
              idle={'rot': 0.012, 'rotSpeed': 1.4})
    L.add('crystal_back_l', 'crystal_large', at=(-72, -218), parent='hip', rot=-0.35, scale=0.85, idle={'rot': 0.03, 'rotSpeed': 1.5})
    L.add('crystal_back_r', 'crystal_medium', at=(72, -212), parent='hip', rot=0.35, scale=0.95, idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': 1.2})
    L.add('back', 'back', at=(0, -130), parent='hip', scale=1.1, idle={'sy': 0.01, 'scaleSpeed': 1.3})
    L.add('horn_l', 'horn_c', at=_centre(L, 'horn_c', (-36, -240), (0.5, 0.95)), pivot=(0.5, 0.95), parent='hip',
          idle={'rot': 0.03, 'rotSpeed': 1.4})
    L.add('torso', 'torso', at=(0, -148), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('chest_swirl', 'vortex', at=(0, -150), parent='torso', scale=0.5, alpha=0.4, add=True, flash=False,
          idle={'spin': 1.1, 'alpha': 0.25, 'alphaSpeed': 2.3})
    L.add('head', 'head', at=(0, -226), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.025, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.5})
    for side, sx, ph in (('l', -1, 0.0), ('r', 1, 1.0)):
        L.add(f'arm_{side}', f'arm_{side}', at=_centre(L, f'arm_{side}', (sx * 84, -192), (0.5, 0.08), 1.1), pivot=(0.5, 0.08), parent='torso', scale=1.1,
              idle={'rot': 0.035, 'rotSpeed': 1.3, 'phase': ph})
    return L, L.finish(height=395, width=324, center=(0, -152), radius=(75, 109))
