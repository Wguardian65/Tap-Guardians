from layout_core import Layout, layout


@layout
def bog_treant():
    L = Layout('bog-treant', unit=3.3)
    L.add('splash', 'splash', at=(0, -13), scale=1.3, alpha=0.85, flash=False, idle={'alpha': 0.15, 'alphaSpeed': 1.8, 'sx': 0.04, 'scaleSpeed': 1.5})
    L.add('roots', 'roots', at=(0, -17), scale=1.3, flash=False)
    L.add('hip', None, at=(0, -46), idle={'y': 0.8, 'moveSpeed': 1.3})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 20, -22), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.3})
    L.add('torso', 'torso', at=(0, -62), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.014, 'sx': 0.007, 'scaleSpeed': 1.5})
    L.add('head', 'head', at=(0, -95), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 0.5, 'moveSpeed': 1.5})
    L.add('upper_arm_r', 'upper_arm_r', at=(48, -74), pivot=(0.15, 0.1), parent='torso', scale=0.85, idle={'rot': 0.04, 'rotSpeed': 1.3, 'phase': 1.0})
    L.add('upper_arm_l', 'upper_arm_l', at=(-40, -80), pivot=(0.8, 0.15), parent='torso', scale=1.3, idle={'rot': 0.04, 'rotSpeed': 1.3})
    L.add('moss_1', 'moss_1', at=(-30, -64), pivot=(0.5, 0.1), parent='upper_arm_l', scale=1.1, idle={'rot': 0.06, 'rotSpeed': 1.9, 'phase': 0.8})
    return L, L.finish(height=383, width=462, center=(0, -58), radius=(100, 130))
