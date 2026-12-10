from layout_core import Layout, layout


@layout
def tomb_knight():
    L = Layout('tomb-knight', unit=1.7)
    L.add('hip', None, at=(0, -105), idle={'y': 2, 'moveSpeed': 1.5})
    L.add('cape_l', 'cape_l', at=(-92, -106), pivot=(0.95, 0.05), parent='hip', scale=1.5, rot=-0.55, idle={'rot': 0.03, 'rotSpeed': 1.3, 'sx': 0.02, 'scaleSpeed': 1.5})
    L.add('cape_r', 'cape_r', at=(98, -111), pivot=(0.05, 0.05), parent='hip', scale=1.3, rot=0.55, idle={'rot': 0.035, 'rotSpeed': 1.4, 'phase': 1.4, 'sx': 0.02, 'scaleSpeed': 1.7})
    L.add('mantle', 'mantle', at=(0, -150), parent='hip', idle={'y': 1.2, 'moveSpeed': 1.7})
    for side, sx, th, sh, ft, thp, shp in (('l', -1, -90, -50, -13, 30, 56), ('r', 1, -85, -46, -14.5, 29, 42)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 25, th), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.5})
        L.add(f'shin_{side}', f'shin_{side}', at=(sx * 25, sh), pivot=(0.5, 0.1), parent=f'thigh_{side}')
        L.add(f'foot_{side}', f'foot_{side}', at=(sx * 25 + (4 if side == 'r' else 0), ft), pivot=(0.5, 0.2), parent=f'shin_{side}')
    L.add('tabard', 'tabard', at=(0, -66), pivot=(0.5, 0.05), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.6, 'sy': 0.01, 'scaleSpeed': 1.6})
    L.add('torso', 'torso', at=(0, -128), pivot=(0.5, 0.92), parent='hip')
    L.add('head', 'head', at=(0, -190), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.6})
    L.add('upper_arm_r', 'upper_arm_r', at=(52, -138), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.6})
    L.add('forearm_r', 'forearm_r', at=(52, -101), pivot=(0.5, 0.1), parent='upper_arm_r', idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 1.0})
    L.add('axe', 'axe', at=(58, -122), pivot=(0.5, 0.7), parent='forearm_r', behind=True, idle={'rot': 0.02, 'rotSpeed': 1.2, 'phase': 0.5})
    L.add('pole', 'pole', at=(58, -40), pivot=(0.5, 0.1), parent='axe', scale=0.62, behind=True)
    L.add('hand_r', 'hand_r', at=(54, -63), pivot=(0.5, 0.15), parent='forearm_r')
    L.add('upper_arm_l', 'upper_arm_l', at=(-52, -138), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': -0.6})
    L.add('forearm_l', 'forearm_l', at=(-52, -101), pivot=(0.5, 0.1), parent='upper_arm_l', idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': -1.0})
    L.add('hand_l', 'hand_l', at=(-52, -63), pivot=(0.5, 0.15), parent='forearm_l')
    L.add('shield', 'shield', at=(-68, -108), parent='forearm_l', idle={'rot': 0.02, 'rotSpeed': 1.3, 'phase': 0.8})
    L.add('pauldron_l', 'pauldron_l', at=(-40, -162), pivot=(0.5, 0.9), parent='torso', behind=True, idle={'rot': 0.03, 'rotSpeed': 1.4})
    L.add('pauldron_r', 'pauldron_r', at=(40, -162), pivot=(0.5, 0.9), parent='torso', behind=True, idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 1})
    return L, L.finish(height=381, width=411, center=(0, -112), radius=(110, 120))
