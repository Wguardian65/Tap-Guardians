from layout_core import Layout, layout


@layout
def lava_golem():
    L = Layout('lava-golem', unit=1.6)
    L.add('hip', None, at=(0, -90), idle={'y': 2.0, 'moveSpeed': 1.5})
    for side, sx in (('l', -1), ('r', 1)):
        x = sx * 30
        L.add(f'thigh_{side}', f'thigh_{side}', at=(x, -66), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0 * sx})
        L.add(f'shin_{side}', f'shin_{side}', at=(x, -36), pivot=(0.5, 0.1), parent=f'thigh_{side}')
        L.add(f'foot_{side}', f'foot_{side}', at=(x, -12), pivot=(0.5, 0.2), parent=f'shin_{side}')
    L.add('torso', 'torso', at=(0, -112), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.6})
    for side, x in (('a', -34), ('b', 0), ('c', 34)):
        L.add(f'flame_{side}', f'flame_{side}', at=(x, -170), pivot=(0.5, 0.9), parent='torso', behind=True, alpha=0.9, flash=False,
              idle={'rot': 0.05, 'rotSpeed': 2.2, 'phase': 1.3 * x / 34, 'sy': 0.05, 'scaleSpeed': 2.6, 'alpha': 0.12, 'alphaSpeed': 3.0})
    L.add('head', 'head', at=(0, -166), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.6})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 78, -122), pivot=(0.5, 0.12), parent='torso',
              idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.6 * sx})
        L.add(f'forearm_{side}', f'forearm_{side}', at=(sx * 78, -72), pivot=(0.5, 0.1), parent=f'upper_arm_{side}',
              idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 1.0 * sx})
        L.add(f'pauldron_{side}', f'pauldron_{side}', at=(sx * 64, -146), pivot=(0.5, 0.6), parent='torso',
              idle={'rot': 0.02, 'rotSpeed': 1.4, 'phase': sx})
    return L, L.finish(height=334, width=341, center=(0, -167), radius=(110, 140))
