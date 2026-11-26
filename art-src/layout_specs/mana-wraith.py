import math

from layout_core import Layout, layout


@layout
def mana_wraith():
    L = Layout('mana-wraith', unit=1.4, hover=36)
    f = 3.8 / 1.4
    cw, chh = L.size['cloak']
    tw, th = L.size['torso']
    hw, hh = L.size['head']
    cloak_c = -10 - chh / 2
    cloak_top = cloak_c - chh / 2
    torso_bottom = cloak_top + 24
    torso_c = torso_bottom - th / 2
    torso_top = torso_bottom - th
    head_bottom = torso_top + 16
    head_c = head_bottom - hh / 2
    shoulder_y = torso_top + 14

    L.add('hip', None, at=(0, 0), idle={'y': 0.5 * f, 'x': 0.25 * f, 'moveSpeed': 1.2})
    L.add('mana_pool', 'pool', at=(0, -4), parent='hip', alpha=0.85, add=True, flash=False, scale=1.5,
          idle={'alpha': 0.2, 'alphaSpeed': 1.8, 'sx': 0.05, 'sy': 0.1, 'scaleSpeed': 1.8})
    L.add('tail_c', 'tail_c', at=(0, cloak_c + 10), parent='hip', scale=1.0, alpha=0.85,
          idle={'rot': 0.04, 'rotSpeed': 1.2, 'phase': 2.4, 'sx': 0.03, 'scaleSpeed': 1.5})
    L.add('tail_b', 'tail_b', at=(-52, cloak_c + 10), parent='hip', alpha=0.9,
          idle={'rot': 0.05, 'rotSpeed': 1.0, 'phase': 1.4, 'sx': 0.03, 'scaleSpeed': 1.3})
    L.add('tail_a', 'tail', at=(52, cloak_c + 10), parent='hip', flip=True,
          idle={'rot': 0.04, 'rotSpeed': 1.1, 'sx': 0.03, 'sy': 0.02, 'scaleSpeed': 1.5})
    L.add('ring_halo', 'ring', at=(0, torso_c - 8), parent='hip', alpha=0.8, add=True, flash=False, scale=1.7,
          idle={'rot': 0.04, 'rotSpeed': 1.0, 'sx': 0.05, 'sy': 0.08, 'scaleSpeed': 1.4})
    L.add('cloak', 'cloak', at=(0, cloak_c), pivot=(0.5, 0.1), parent='hip',
          idle={'sx': 0.012, 'sy': 0.01, 'scaleSpeed': 1.3, 'rot': 0.01, 'rotSpeed': 1.0})
    L.add('torso', 'torso', at=(0, torso_c), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('core', 'core', at=(0, torso_c + 6), parent='hip', scale=0.7, add=True, flash=False,
          idle={'alpha': 0.2, 'alphaSpeed': 2.2, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 2.2})
    L.add('chain', 'chain', at=(0, torso_bottom - 4), parent='hip', scale=0.8, flash=False)
    for side, sx in (('l', -1), ('r', 1)):
        aw, ah = L.size[f'arm_{side}']
        ax, ay = sx * (tw / 2 + 4), shoulder_y + ah * 0.42
        arm = L.add(f'arm_{side}', f'arm_{side}', at=(ax, ay), pivot=(0.5 - sx * 0.2, 0.1), parent='hip',
                    idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.8 * sx})
        _, hhh = L.size[f'hand_{side}']
        L.add(f'hand_{side}', f'hand_{side}', at=(ax + sx * 2, ay + ah / 2 + hhh * 0.3), parent=arm,
              idle={'rot': 0.05, 'rotSpeed': 1.8, 'phase': 0.4 * sx})
        L.add(f'shoulder_{side}', f'shoulder_{side}', at=(sx * (tw / 2 + 6), shoulder_y + 6), parent='hip', scale=0.8)
    L.add('head', 'head', at=(0, head_c), pivot=(0.5, 0.8), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.0, 'y': 0.3 * f, 'moveSpeed': 1.5})
    L.add('face', 'face', at=(0, head_c + 6), parent='head', scale=0.7, flash=False)
    for i, (img, rx, ry, spd) in enumerate((('orb_a', 34, 9, 0.8), ('orb_b', 30, 8, 1.1), ('orb_a', 38, 10, 1.4))):
        L.add(f'orb_{i}', img, at=(0, torso_c), parent='hip', add=True, flash=False, scale=1.6,
              idle={'orbitRx': rx * 3.8, 'orbitRy': ry * 3.8, 'orbitSpeed': spd, 'phase': i * 2 * math.pi / 3, 'alpha': 0.15, 'alphaSpeed': 2.4})
    return L, L.finish(height=369, width=357, center=(0, -49), radius=(60, 85))
