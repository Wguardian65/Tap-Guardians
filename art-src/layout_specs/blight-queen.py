import math

from layout_core import Layout, layout


@layout
def blight_queen():
    L = Layout('blight-queen', unit=3.6)
    L.add('roots_l', 'roots_l', at=(-44, -17), pivot=(0.8, 0.2), flash=False, idle={'rot': 0.02, 'rotSpeed': 1.0})
    L.add('roots_r', 'roots_r', at=(44, -17), pivot=(0.2, 0.2), flash=False, idle={'rot': 0.02, 'rotSpeed': 1.0, 'phase': 1.0})
    L.add('roots_c', 'roots_c', at=(0, -14), flash=False, idle={'sy': 0.02, 'scaleSpeed': 1.2})
    L.add('hip', None, at=(0, -46), idle={'y': 0.8, 'moveSpeed': 1.2})
    L.add('crystal_glow', 'crystal_large', at=(0, -90), parent='hip', behind=True, alpha=0.0, add=True, flash=False, scale=2.2, idle={'alpha': 0.3, 'alphaSpeed': 1.8})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'thigh_{side}', f'leg_{side}', at=(sx * 15, -27), pivot=(0.5, 0.1), parent='hip', scale=1.1, idle={'rot': 0.01, 'rotSpeed': 1.2})
    L.add('torso', 'torso', at=(0, -78), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.4})
    L.add('crown', 'crown', at=(0, -118), pivot=(0.5, 0.8), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.0, 'y': 0.6, 'moveSpeed': 1.4})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 38, -92), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.2, 'phase': 0.7 * sx})
        L.add(f'forearm_{side}', f'forearm_{side}', at=(sx * 44, -68), pivot=(0.5, 0.1), parent=f'upper_arm_{side}', idle={'rot': 0.05, 'rotSpeed': 1.3, 'phase': 1.0 * sx})
    for i, (img, rx, ry, spd, ph) in enumerate((('crystal_small_1', 170, 50, 1.0, 0.0), ('crystal_small_2', 190, 55, 1.3, 2.1), ('crystal_large', 160, 45, 0.8, 4.2))):
        L.add(f'orb_{i}', img, at=(0, -70), parent='torso', scale=1.4 if i < 2 else 0.9, alpha=0.95, flash=False,
              idle={'orbitRx': rx, 'orbitRy': ry, 'orbitSpeed': spd, 'phase': ph, 'alpha': 0.2, 'alphaSpeed': 2.6})
    return L, L.finish(height=493, width=446, center=(0, -68), radius=(120, 160))
