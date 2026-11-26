from layout_core import Layout, layout


@layout
def ash_demon():
    L = Layout('ash-demon', unit=1.75)
    leg_h = 86
    L.add('hip', None, at=(0, -leg_h), idle={'y': 1.7, 'moveSpeed': 1.5})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'cape_{side}', f'cape_{side}', at=(sx * 24, -leg_h + 42), pivot=(0.5, 0.05), parent='hip', scale=0.9,
              idle={'rot': 0.035, 'rotSpeed': 1.3, 'phase': 1.6 * sx, 'sy': 0.01, 'scaleSpeed': 1.4})
    for side, sx in (('l', -1), ('r', 1)):
        x = sx * 24
        L.add(f'thigh_{side}', f'thigh_{side}', at=(x, -leg_h + 19), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.5})
        L.add(f'shin_{side}', f'shin_{side}', at=(x, -leg_h + 51), pivot=(0.5, 0.1), parent=f'thigh_{side}')
        L.add(f'foot_{side}', f'foot_{side}', at=(x, -leg_h + 75), pivot=(0.5, 0.2), parent=f'shin_{side}')
    torso_y = -leg_h + 10 - 89 / 2
    top = torso_y - 89 / 2
    L.add('torso', 'torso', at=(0, torso_y), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.6})
    L.add('glow', 'torso', at=(0, torso_y), parent='torso', add=True, alpha=0.0, flash=False, idle={'alpha': 0.4, 'alphaSpeed': 2.2})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'wing_{side}', f'wing_{side}', at=(sx * 76, top + 36), pivot=(0.88 if sx < 0 else 0.12, 0.3), parent='torso', behind=True, scale=1.7,
              idle={'rot': 0.05, 'rotSpeed': 1.0, 'phase': 0.5 * sx, 'sy': 0.012, 'scaleSpeed': 1.0})
    L.add('head', 'head', at=(0, top - 8), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.0, 'moveSpeed': 1.6})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'horn_{side}', f'horn_{side}', at=(sx * 27, top - 18), pivot=(0.5, 0.9), parent='head', behind=True,
              idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': sx})
    for side, sx in (('l', -1), ('r', 1)):
        ax = sx * 58
        ay = top + 14
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(ax, ay + 21), pivot=(0.5, 0.12), parent='torso',
              idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.6 * sx})
        L.add(f'forearm_{side}', f'forearm_{side}', at=(ax + sx * 1, ay + 21 + 28), pivot=(0.5, 0.1), parent=f'upper_arm_{side}',
              idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 1.0 * sx})
    L.add('axe', 'axe', at=(60, ay + 58), pivot=(0.5, 0.62), parent='forearm_r', behind=True, rot=0.7, scale=0.95,
          idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.5})
    return L, L.finish(height=362, width=434, center=(0, -181), radius=(120, 150))
