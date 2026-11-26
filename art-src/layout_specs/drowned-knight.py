from layout_core import Layout, layout


@layout
def drowned_knight():
    L = Layout('drowned-knight', unit=1.55)
    L.add('hip', None, at=(0, -100), idle={'y': 2, 'moveSpeed': 1.4})
    L.add('cape', 'cape', at=(0, -113), pivot=(0.5, 0.05), parent='hip', scale=1.6, idle={'rot': 0.03, 'rotSpeed': 1.3, 'sx': 0.015, 'sy': 0.01, 'scaleSpeed': 1.3})
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'leg_{side}', f'leg_{side}', at=(sx * 25, -54), pivot=(0.5, 0.1), parent='hip', scale=1.25, idle={'rot': 0.012, 'rotSpeed': 1.4, 'phase': 0 if sx > 0 else 3.14})
    L.add('trident', 'trident', at=(-70, -134), pivot=(0.5, 0.55), parent='hip', scale=1.15, idle={'rot': 0.01, 'rotSpeed': 1.2})
    L.add('torso', 'torso', at=(0, -148), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('head', 'head', at=(0, -230), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.025, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.4})
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'arm_{side}', f'arm_{side}', at=(sx * 56, -150), pivot=(0.5, 0.1), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.3, 'phase': 0.6 * sx})
    return L, L.finish(height=417, width=305, center=(0, -209), radius=(76, 139))
