from layout_core import Layout, layout


@layout
def seraph_guard():
    L = Layout('seraph-guard', unit=4.2)
    L.add('hip', None, at=(0, -37), idle={'y': 0.8, 'moveSpeed': 1.5})
    L.add('wing_l', 'wing_l', at=(-18 - 0.42 * 66 * 1.35, -58 - 0.35 * 33 * 1.35), pivot=(0.92, 0.85), parent='hip', behind=True, scale=1.35, rot=0.55, idle={'rot': 0.035, 'rotSpeed': 1.2})
    L.add('wing_r', 'wing_r', at=(18 + 0.42 * 65 * 1.35, -58 - 0.35 * 37 * 1.35), pivot=(0.08, 0.85), parent='hip', behind=True, scale=1.35, rot=-0.55, idle={'rot': 0.035, 'rotSpeed': 1.2, 'phase': 1.5})
    L.add('cape', 'cape', at=(0, -42), pivot=(0.5, 0.05), parent='hip', behind=True, idle={'rot': 0.03, 'rotSpeed': 1.3, 'sy': 0.012, 'scaleSpeed': 1.4})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 10, -29), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.5})
        L.add(f'shin_{side}', f'shin_{side}', at=(sx * 10, -11), pivot=(0.5, 0.1), parent=f'thigh_{side}')
    L.add('torso', 'torso', at=(0, -53), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.6})
    L.add('head', 'head', at=(0, -78), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.025, 'rotSpeed': 1.1, 'y': 0.5, 'moveSpeed': 1.6})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 33, -53), pivot=(0.5, 0.1), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.6 * sx})
    L.add('shield', 'shield', at=(42, -54), pivot=(0.5, 0.2), parent='upper_arm_r', rot=-1.45, idle={'rot': 0.015, 'rotSpeed': 1.4})
    return L, L.finish(height=479, width=727, center=(0, -57), radius=(150, 130))
