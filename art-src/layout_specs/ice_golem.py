from layout_core import Layout, layout


@layout
def ice_golem():
    L = Layout('ice-golem', unit=1.7)
    L.add('hip', None, at=(0, -100), idle={'y': 2.5, 'moveSpeed': 1.5})
    for i, (img, x, y, rot, sc) in enumerate((('crystal_1', -46, -200, -0.3, 1.3), ('crystal_3', -26, -214, -0.12, 1.2), ('crystal_2', 28, -216, 0.1, 1.3), ('crystal_4', 50, -200, 0.32, 1.3), ('crystal_5', 0, -226, 0.0, 1.1))):
        L.add(f'spire_{i}', img, at=(x, y), pivot=(0.5, 0.85), parent='hip', behind=True, rot=rot, scale=sc, alpha=0.95, idle={'alpha': 0.08, 'alphaSpeed': 2.0, 'phase': i * 1.0})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 32, -50), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.5})
    L.add('torso', 'torso', at=(0, -124), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.6})
    L.add('arm_l', 'arm_l', at=(-84, -140), pivot=(0.7, 0.12), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': -0.6})
    L.add('arm_r', 'arm_r', at=(84, -138), pivot=(0.3, 0.12), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.6})
    L.add('head', 'head', at=(0, -200), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.6})
    return L, L.finish(height=430, width=381, center=(0, -127), radius=(115, 140))
