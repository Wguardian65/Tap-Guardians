from layout_core import Layout, layout


@layout
def time_phantom():
    L = Layout('time-phantom', unit=3.6, hover=36)
    L.add('hip', None, at=(0, -60), idle={'y': 0.5, 'x': 0.25, 'moveSpeed': 1.2})
    L.add('aura', 'fx', at=(0, -70), parent='hip', alpha=0.6, add=True, flash=False, scale=2.0,
          idle={'alpha': 0.25, 'alphaSpeed': 2.0, 'sx': 0.06, 'sy': 0.06, 'scaleSpeed': 2.0})
    L.add('clock_ring', 'ring', at=(0, -64), parent='hip', alpha=0.95, flash=False, scale=1.25,
          idle={'rot': 0.04, 'rotSpeed': 0.9, 'sx': 0.03, 'sy': 0.05, 'scaleSpeed': 1.4})
    L.add('tail_b', 'tail', at=(0, -20), pivot=(0.5, 0.1), parent='hip', flip=True, scale=0.9, alpha=0.9,
          idle={'rot': 0.05, 'rotSpeed': 1.0, 'phase': 1.6, 'sx': 0.03, 'scaleSpeed': 1.3})
    L.add('tail_a', 'tail', at=(0, -30), pivot=(0.5, 0.1), parent='hip',
          idle={'rot': 0.04, 'rotSpeed': 1.1, 'sx': 0.03, 'sy': 0.02, 'scaleSpeed': 1.5})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'arm_{side}', f'arm_{side}', at=(sx * 36, -58), pivot=(0.5 - sx * 0.35, 0.1), parent='hip',
              idle={'rot': 0.03, 'rotSpeed': 1.3, 'phase': 0.8 * sx})
    L.add('torso', 'torso', at=(0, -66), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('head', 'head', at=(0, -90), pivot=(0.5, 0.8), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.0, 'y': 0.3, 'moveSpeed': 1.5})
    L.add('halo', 'ring', at=(0, -106), parent='hip', scale=0.5, flash=False, idle={'sx': 0.04, 'scaleSpeed': 1.6, 'y': 0.3, 'moveSpeed': 1.5})
    L.add('hourglass', 'hourglass', at=(38, -50), parent='hip', flash=False,
          idle={'orbitRx': 5 * 3.6, 'orbitRy': 8 * 3.6, 'orbitSpeed': 1.0, 'rot': 0.12, 'rotSpeed': 1.6})
    return L, L.finish(height=414, width=389, center=(0, -58), radius=(27, 37))
