from layout_core import Layout, layout


@layout
def infernal_monarch():
    L = Layout('infernal-monarch', unit=1.8)
    L.add('hip', None, at=(0, -85), idle={'y': 1.6, 'moveSpeed': 1.4})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'cape_{side}', f'cape_{side}', at=(sx * 32, -78), pivot=(0.5, 0.05), parent='hip', scale=1.3,
              idle={'rot': 0.04, 'rotSpeed': 1.2, 'phase': 1.5 * sx, 'sy': 0.012, 'scaleSpeed': 1.3})
    for side, sx in (('l', -1), ('r', 1)):
        x = sx * 27
        L.add(f'thigh_{side}', f'thigh_{side}', at=(x, -65), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.4})
        L.add(f'shin_{side}', f'shin_{side}', at=(x, -34), pivot=(0.5, 0.1), parent=f'thigh_{side}')
        L.add(f'foot_{side}', f'foot_{side}', at=(x, -11), pivot=(0.5, 0.2), parent=f'shin_{side}')
    L.add('torso', 'torso', at=(0, -123), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('glow', 'torso', at=(0, -123), parent='torso', add=True, alpha=0.0, flash=False, idle={'alpha': 0.4, 'alphaSpeed': 2.0})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'wing_{side}', f'wing_{side}', at=(sx * 82, -142), pivot=(0.9 if sx < 0 else 0.1, 0.15), parent='torso', behind=True, scale=1.55,
              idle={'rot': 0.06, 'rotSpeed': 1.0, 'phase': 0.5 * sx, 'sy': 0.015, 'scaleSpeed': 1.0})
    L.add('head', 'head', at=(0, -183), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.025, 'rotSpeed': 1.1, 'y': 1.2, 'moveSpeed': 1.4})
    L.add('head_glow', 'head', at=(0, -183), parent='head', add=True, alpha=0.0, flash=False, idle={'alpha': 0.3, 'alphaSpeed': 3.0})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'horn_{side}', f'horn_{side}', at=(sx * 34, -199), pivot=(0.5, 0.9), parent='head', behind=True,
              idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': sx})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 64, -138), pivot=(0.5, 0.12), parent='torso',
              idle={'rot': 0.04, 'rotSpeed': 1.3, 'phase': 0.6 * sx})
        L.add(f'forearm_{side}', f'forearm_{side}', at=(sx * 64, -99), pivot=(0.5, 0.1), parent=f'upper_arm_{side}',
              idle={'rot': 0.05, 'rotSpeed': 1.3, 'phase': 1.0 * sx})
    L.add('axe', 'axe', at=(70, -76), pivot=(0.5, 0.6), parent='forearm_r', behind=True, rot=0.5, scale=1.0,
          idle={'rot': 0.04, 'rotSpeed': 1.3, 'phase': 0.5})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'pauldron_{side}', f'pauldron_{side}', at=(sx * 60, -158), pivot=(0.5, 0.6), parent='torso', scale=0.85,
              idle={'rot': 0.025, 'rotSpeed': 1.3, 'phase': sx})
    return L, L.finish(height=398, width=481, center=(0, -199), radius=(150, 170))
