from layout_core import Layout, layout


@layout
def flame_drake():
    L = Layout('flame-drake', unit=1.35)
    L.add('hip', None, at=(0, -120), idle={'y': 1.8, 'moveSpeed': 1.5})
    L.add('tail', 'tail', at=(-40, -52), pivot=(0.95, 0.2), parent='hip', behind=True,
          idle={'rot': 0.05, 'rotSpeed': 1.3, 'phase': 0.4, 'sy': 0.01, 'scaleSpeed': 1.5})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'shin_{side}', f'shin_{side}', at=(sx * 30, -40), pivot=(0.5, 0.12), parent='hip', idle={'rot': 0.014, 'rotSpeed': 1.5, 'phase': 1.5 * sx})
    L.add('torso', 'torso', at=(0, -118), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.6})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 40, -90), pivot=(0.5, 0.1), parent='torso', behind=True, rot=-0.35 * sx, scale=0.85,
              idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.5 * sx})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'wing_{side}', f'wing_{side}', at=(sx * 82, -158), pivot=(0.86 if sx < 0 else 0.14, 0.15), parent='torso', behind=True, scale=1.45,
              idle={'rot': 0.05, 'rotSpeed': 1.0, 'phase': 0.5 * sx, 'sy': 0.012, 'scaleSpeed': 1.0})
        L.add(f'forearm_{side}', f'forearm_{side}', at=(sx * 60, -98), pivot=(0.78 if sx < 0 else 0.22, 0.08), parent='torso', flip=sx > 0,
              idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 1.0 * sx})
        L.add(f'pauldron_{side}', f'pauldron_{side}', at=(sx * 34, -144), pivot=(0.5, 0.5), parent='torso', scale=0.9,
              idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': sx})
    L.add('flame_a', 'flame_a', at=(-52, -160), parent='torso', behind=True, add=True, alpha=0.55, flash=False,
          idle={'alpha': 0.3, 'alphaSpeed': 3.0, 'sy': 0.08, 'scaleSpeed': 3.2})
    L.add('flame_b', 'flame_b', at=(56, -160), parent='torso', behind=True, flip=True, add=True, alpha=0.55, flash=False,
          idle={'alpha': 0.3, 'alphaSpeed': 3.4, 'phase': 1.3, 'sy': 0.08, 'scaleSpeed': 3.4})
    L.add('head', 'head', at=(-6, -192), pivot=(0.6, 0.9), parent='torso', idle={'rot': 0.035, 'rotSpeed': 1.1, 'y': 1.0, 'moveSpeed': 1.6})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'horn_{side}', f'horn_{side}', at=(sx * 30 - 6, -208), pivot=(0.5, 0.9), parent='head', behind=True,
              idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': sx})
    return L, L.finish(height=336, width=352, center=(0, -168), radius=(110, 140))
