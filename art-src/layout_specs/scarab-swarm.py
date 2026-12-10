import math

from layout_core import Layout, layout


@layout
def scarab_swarm():
    L = Layout('scarab-swarm', unit=2.1, hover=40)
    cx, cy = 0, -125
    L.add('hip', None, at=(cx, cy), idle={'y': 3.5, 'moveSpeed': 1.4})
    for i, (img, sc, sp, ph) in enumerate((('trail_1', 2.2, 0.7, 0.0), ('trail_2', 2.0, -0.55, 1.6), ('trail_3', 2.4, 0.4, 3.1), ('trail_4', 2.1, -0.8, 4.6))):
        L.add(f'trail_{i + 1}', img, at=(cx, cy), parent='hip', alpha=0.7, flash=False, scale=sc, idle={'spin': sp, 'alpha': 0.2, 'alphaSpeed': 1.5 + 0.3 * i, 'phase': ph})
    L.add('wing_l', 'wing_l', at=(cx - 48, cy - 4), pivot=(0.9, 0.5), parent='hip', scale=1.2, idle={'rot': 0.06, 'rotSpeed': 1.6})
    L.add('wing_r', 'wing_r', at=(cx + 48, cy - 4), pivot=(0.1, 0.5), parent='hip', scale=1.2, idle={'rot': 0.06, 'rotSpeed': 1.6, 'phase': 1.5})
    L.add('ring_back', 'ring_a', at=(cx, cy - 4), parent='hip', scale=2.3, rot=-0.12, flash=False, idle={'rot': 0.03, 'rotSpeed': 0.9, 'sy': 0.06, 'scaleSpeed': 1.2})

    slots = (
        ('beetle_1', 0.30, 1.0), ('beetle_2', 0.78, 0.85), ('beetle_3', 1.26, 1.0), ('beetle_4', 1.74, 0.9), ('beetle_5', 2.22, 0.95),
        ('beetle_6', 2.70, 0.85), ('beetle_7', 3.18, 1.2), ('beetle_8', 3.66, 0.95), ('beetle_9', 4.14, 1.0), ('beetle_10', 4.62, 0.95),
    )
    front, back = [], []
    for k, (img, a, sc) in enumerate(slots):
        x = cx + 120 * math.cos(a * 1.35 + 0.2)
        y = cy - 6 + 68 * math.sin(a * 1.35 + 0.2)
        (front if y > cy - 6 else back).append((k, img, x, y, sc))
    for k, img, x, y, sc in back:
        L.add(f'swarm_{k + 1}', img, at=(x, y), parent='hip', scale=sc * 0.85, flash=False, idle={'orbitRx': 26 + 3 * (k % 3), 'orbitRy': 15, 'orbitSpeed': 1.5 + 0.2 * (k % 4), 'phase': 0.9 * k, 'rot': 0.12, 'rotSpeed': 2.4, 'sx': 0.03, 'scaleSpeed': 3})
    L.add('core', 'core', at=(cx, cy), parent='hip', scale=1.5, idle={'sx': 0.025, 'sy': 0.025, 'scaleSpeed': 2.4})
    L.add('gem_glow', 'gem', at=(cx, cy - 4), parent='hip', scale=0.9, alpha=0.3, add=True, flash=False, idle={'alpha': 0.25, 'alphaSpeed': 2.8})
    L.add('ring_front', 'ring_b', at=(cx, cy + 58), parent='hip', scale=2.1, rot=0.06, flash=False, idle={'rot': 0.03, 'rotSpeed': 1.0, 'sy': 0.06, 'scaleSpeed': 1.4, 'phase': 1})
    for k, img, x, y, sc in front:
        L.add(f'swarm_{k + 1}', img, at=(x, y), parent='hip', scale=sc * 1.0, flash=False, idle={'orbitRx': 28 + 3 * (k % 3), 'orbitRy': 16, 'orbitSpeed': 1.5 + 0.2 * (k % 4), 'phase': 0.9 * k, 'rot': 0.12, 'rotSpeed': 2.4, 'sx': 0.03, 'scaleSpeed': 3})
    return L, L.finish(height=445, width=613, center=(0, -125), radius=(180, 100))
