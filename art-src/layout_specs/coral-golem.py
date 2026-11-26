from layout_core import Layout, layout


@layout
def coral_golem():
    L = Layout('coral-golem', unit=1.5)
    L.add('hip', None, at=(0, -118), idle={'y': 2.5, 'moveSpeed': 1.4})
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 36, -85), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.4, 'phase': 0 if sx > 0 else 3.14})
        L.add(f'shin_{side}', f'shin_{side}', at=(sx * 36, -32), pivot=(0.5, 0.1), parent=f'thigh_{side}')
    L.add('torso', 'torso', at=(0, -148), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.014, 'sx': 0.007, 'scaleSpeed': 1.5})
    L.add('head', 'head', at=(0, -210), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.5})
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 82, -166), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.3, 'phase': 0.6 * sx})
        L.add(f'forearm_{side}', f'forearm_{side}', at=(sx * 85, -114), pivot=(0.5, 0.1), parent=f'upper_arm_{side}', idle={'rot': 0.05, 'rotSpeed': 1.3, 'phase': 1.0 * sx})
    return L, L.finish(height=378, width=345, center=(0, -189), radius=(86, 126))
