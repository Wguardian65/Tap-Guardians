from layout_core import Layout, layout


@layout
def snow_beast():
    L = Layout('snow-beast', unit=1.5)
    L.add('hip', None, at=(0, -112), idle={'y': 2.5, 'moveSpeed': 1.5})
    for i, (img, x, y, rot, sc) in enumerate((('icicle_1', -74, -196, -0.5, 1.3), ('icicle_2', -56, -204, -0.28, 1.2), ('icicle_3', 0, -214, 0.0, 1.0), ('icicle_4', 56, -204, 0.28, 1.2), ('icicle_5', 74, -196, 0.5, 1.3))):
        L.add(f'spike_{i}', img, at=(x, y), pivot=(0.5, 0.85), parent='hip', behind=True, rot=rot, scale=sc, idle={'rot': 0.03, 'rotSpeed': 1.3, 'phase': i * 0.9})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'leg_{side}', f'leg_{side}', at=(sx * 34, -58), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.016, 'rotSpeed': 1.6, 'phase': 0.0 if side == 'l' else 3.14})
    L.add('fur_tuft', 'fur_tuft', at=(0, -112), pivot=(0.5, 0.3), parent='hip', idle={'sx': 0.01, 'sy': 0.014, 'scaleSpeed': 1.7})
    L.add('torso', 'torso', at=(0, -158), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.014, 'sx': 0.008, 'scaleSpeed': 1.7})
    L.add('arm_l', 'arm_l', at=(-76, -150), pivot=(0.55, 0.1), parent='torso', idle={'rot': 0.045, 'rotSpeed': 1.4, 'phase': -0.5})
    L.add('arm_r', 'arm_r', at=(76, -150), pivot=(0.45, 0.1), parent='torso', idle={'rot': 0.045, 'rotSpeed': 1.4, 'phase': 0.7})
    L.add('head', 'head', at=(0, -226), pivot=(0.5, 0.8), parent='torso', idle={'rot': 0.035, 'rotSpeed': 1.3, 'y': 1.5, 'moveSpeed': 1.8})
    return L, L.finish(height=410, width=300, center=(0, -136), radius=(105, 140))
