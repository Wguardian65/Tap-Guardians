from layout_core import Layout, layout


@layout
def magma_elemental():
    L = Layout('magma-elemental', unit=1.6, hover=34)
    L.add('hip', None, at=(0, -125), idle={'y': 3.0, 'moveSpeed': 1.4})
    L.add('aura', 'swirl', at=(0, -125), parent='hip', behind=True, alpha=0.45, add=True, flash=False, scale=2.0,
          idle={'spin': 0.6, 'alpha': 0.25, 'alphaSpeed': 1.8, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.6})
    L.add('flame_tail', 'flame_tail', at=(0, -40), pivot=(0.5, 0.05), parent='hip', behind=True, alpha=0.95, flash=False,
          idle={'rot': 0.07, 'rotSpeed': 1.8, 'sy': 0.06, 'scaleSpeed': 2.6, 'alpha': 0.1, 'alphaSpeed': 2.6})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 26, -64), pivot=(0.5, 0.1), parent='hip',
              idle={'rot': 0.04, 'rotSpeed': 1.5, 'phase': 1.5 * sx, 'y': 2.5, 'moveSpeed': 1.4})
    L.add('torso', 'torso', at=(0, -124), pivot=(0.5, 0.8), parent='hip', idle={'sy': 0.014, 'sx': 0.007, 'scaleSpeed': 1.9})
    L.add('core_glow', 'torso', at=(0, -124), parent='torso', add=True, alpha=0.0, flash=False, idle={'alpha': 0.35, 'alphaSpeed': 2.6})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'spike_{side}', f'spike_{side}', at=(sx * 40, -206), pivot=(0.5, 0.9), parent='torso', behind=True, rot=0.35 * sx,
              idle={'rot': 0.05, 'rotSpeed': 1.7, 'phase': sx})
    L.add('flame_head', 'flame_head', at=(0, -234), pivot=(0.5, 0.9), parent='torso', behind=True, alpha=0.95, flash=False,
          idle={'sy': 0.12, 'sx': 0.05, 'scaleSpeed': 3.2, 'alpha': 0.15, 'alphaSpeed': 3.0})
    L.add('head', 'head', at=(0, -186), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.6})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 78, -129), pivot=(0.5, 0.12), parent='torso',
              idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.6 * sx})
        L.add(f'forearm_{side}', f'forearm_{side}', at=(sx * 80, -76), pivot=(0.5, 0.08), parent=f'upper_arm_{side}',
              idle={'rot': 0.06, 'rotSpeed': 1.6, 'phase': 1.0 * sx})
        L.add(f'pauldron_{side}', f'pauldron_{side}', at=(sx * 66, -154), pivot=(0.5, 0.5), parent='torso',
              idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': sx})
    for i, (img, rx, ry, spd, ph) in enumerate((('debris_1', 112, 30, 0.8, 0.0), ('debris_2', 100, 26, 1.1, 2.2), ('debris_3', 120, 32, 0.9, 4.2))):
        L.add(f'orbit_{i}', img, at=(0, -125), parent='hip', behind=True, flash=False,
              idle={'orbitRx': rx, 'orbitRy': ry, 'orbitSpeed': spd, 'phase': ph, 'rot': 0.1, 'rotSpeed': 2})
    return L, L.finish(height=410, width=325, center=(0, -205), radius=(105, 150))
