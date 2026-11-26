import math

from layout_core import Layout, layout


@layout
def mana_wraith():
    L = Layout('mana-wraith', unit=3.8, hover=36)
    L.add('hip', None, at=(0, -60), idle={'y': 0.5, 'x': 0.25, 'moveSpeed': 1.2})
    L.add('mana_pool', 'fx', at=(0, -12), parent='hip', alpha=0.8, add=True, flash=False, scale=1.5,
          idle={'alpha': 0.2, 'alphaSpeed': 1.8, 'sx': 0.05, 'sy': 0.1, 'scaleSpeed': 1.8})
    L.add('ring_halo', 'ring', at=(0, -58), parent='hip', alpha=0.8, add=True, flash=False, scale=1.5,
          idle={'rot': 0.04, 'rotSpeed': 1.0, 'sx': 0.05, 'sy': 0.08, 'scaleSpeed': 1.4})
    L.add('tail_c', 'tail', at=(0, -18), pivot=(0.5, 0.1), parent='hip', scale=0.8, alpha=0.85, rot=0.1,
          idle={'rot': 0.05, 'rotSpeed': 1.2, 'phase': 2.4, 'sx': 0.03, 'scaleSpeed': 1.5})
    L.add('tail_b', 'tail', at=(0, -26), pivot=(0.5, 0.1), parent='hip', flip=True, scale=0.9, alpha=0.9,
          idle={'rot': 0.05, 'rotSpeed': 1.0, 'phase': 1.4, 'sx': 0.03, 'scaleSpeed': 1.3})
    L.add('tail_a', 'tail', at=(0, -36), pivot=(0.5, 0.1), parent='hip',
          idle={'rot': 0.04, 'rotSpeed': 1.1, 'sx': 0.03, 'sy': 0.02, 'scaleSpeed': 1.5})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'arm_{side}', f'arm_{side}', at=(sx * 30, -60), pivot=(0.5 - sx * 0.35, 0.1), parent='hip',
              idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.8 * sx})
    L.add('torso', 'torso', at=(0, -62), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('head', 'head', at=(0, -83), pivot=(0.5, 0.8), parent='hip', scale=1.15, idle={'rot': 0.02, 'rotSpeed': 1.0, 'y': 0.3, 'moveSpeed': 1.5})
    for i, (img, rx, ry, spd) in enumerate((('orb_a', 34, 9, 0.8), ('orb_b', 30, 8, 1.1), ('orb_c', 38, 10, 1.4))):
        L.add(f'orb_{i}', img, at=(0, -62), parent='hip', add=True, flash=False, scale=1.1,
              idle={'orbitRx': rx * 3.8, 'orbitRy': ry * 3.8, 'orbitSpeed': spd, 'phase': i * 2 * math.pi / 3, 'alpha': 0.15, 'alphaSpeed': 2.4})
    return L, L.finish(height=369, width=357, center=(0, -49), radius=(23, 32))
