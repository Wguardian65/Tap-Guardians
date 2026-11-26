from layout_core import Layout, layout


@layout
def rift_walker():
    L = Layout('rift-walker', unit=3.8, hover=34)
    L.add('hip', None, at=(0, -50), idle={'y': 0.5, 'x': 0.25, 'moveSpeed': 1.2})
    L.add('floor_rift', 'fx', at=(0, -4), parent='hip', alpha=0.85, add=True, flash=False, scale=1.5,
          idle={'alpha': 0.15, 'alphaSpeed': 1.8, 'sx': 0.05, 'sy': 0.12, 'scaleSpeed': 1.8})
    L.add('cloak', 'cloak', at=(0, -17), pivot=(0.5, 0.05), parent='hip',
          idle={'sx': 0.012, 'sy': 0.01, 'scaleSpeed': 1.3, 'rot': 0.01, 'rotSpeed': 1.0})
    L.add('lower', 'lower', at=(0, -41), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.01, 'rotSpeed': 1.1, 'phase': 0.7})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'arm_{side}', f'arm_{side}', at=(sx * 35, -60), pivot=(0.5 - sx * 0.35, 0.1), parent='hip',
              idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 0.8 * sx})
    L.add('torso', 'torso', at=(0, -64), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('rift_ring', 'ring', at=(0, -61), parent='hip', alpha=0.95, flash=False, scale=0.85,
          idle={'spin': 0.7, 'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 2.0})
    L.add('head', 'head', at=(0, -86), pivot=(0.5, 0.8), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.0, 'y': 0.3, 'moveSpeed': 1.5})
    return L, L.finish(height=380, width=395, center=(0, -50), radius=(26, 32))
