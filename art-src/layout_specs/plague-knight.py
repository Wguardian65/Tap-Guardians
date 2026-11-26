from layout_core import Layout, layout


@layout
def plague_knight():
    L = Layout('plague-knight', unit=3.3)
    L.add('hip', None, at=(0, -46), idle={'y': 0.7, 'moveSpeed': 1.5})
    L.add('cape', 'cape', at=(0, -62), pivot=(0.5, 0.05), parent='hip', scale=1.1, idle={'rot': 0.03, 'rotSpeed': 1.2, 'sy': 0.01, 'scaleSpeed': 1.3})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'thigh_{side}', f'leg_{side}', at=(sx * 13, -22), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.4})
    L.add('axe', 'axe', at=(60, -62), pivot=(0.3, 0.8), parent='hip', rot=-0.3, scale=1.2, idle={'rot': 0.015, 'rotSpeed': 1.3})
    L.add('torso', 'torso', at=(0, -70), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('helm', 'helm', at=(0, -104), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.1, 'y': 0.5, 'moveSpeed': 1.4})
    L.add('arm_r', 'arm_r', at=(38, -74), pivot=(0.3, 0.1), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 1.5})
    L.add('arm_l', 'arm_l', at=(-38, -74), pivot=(0.7, 0.1), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.4})
    L.add('shield', 'shield', at=(-40, -62), pivot=(0.5, 0.2), parent='arm_l', scale=0.9, idle={'rot': 0.02, 'rotSpeed': 1.4, 'phase': 0.6})
    return L, L.finish(height=399, width=459, center=(0, -60), radius=(110, 140))
