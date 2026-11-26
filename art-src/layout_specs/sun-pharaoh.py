from layout_core import Layout, layout


@layout
def sun_pharaoh():
    L = Layout('sun-pharaoh', unit=1.5)
    L.add('hip', None, at=(0, -108), idle={'y': 2.5, 'moveSpeed': 1.3})
    L.add('cape_c', 'cape_c', at=(0, -112), pivot=(0.5, 0.05), parent='hip', scale=2.0, idle={'sx': 0.02, 'sy': 0.012, 'scaleSpeed': 1.2, 'rot': 0.012, 'rotSpeed': 1.0})
    L.add('cape_l', 'cape_l', at=(-80, -123), pivot=(0.9, 0.1), parent='hip', scale=1.5, rot=-0.55, idle={'rot': 0.04, 'rotSpeed': 1.3})
    L.add('cape_r', 'cape_r', at=(93, -135), pivot=(0.1, 0.1), parent='hip', scale=1.3, rot=0.55, idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 1.5})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'shin_{side}', f'shin_{side}', at=(sx * 20, -63), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 0 if side == 'l' else 3.14})
        L.add(f'foot_{side}', f'foot_{side}', at=(sx * 20, -13), pivot=(0.5, 0.2), parent=f'shin_{side}')
    L.add('robe', 'robe', at=(0, -78), pivot=(0.5, 0.05), parent='hip', scale=1.5, idle={'rot': 0.02, 'rotSpeed': 1.5, 'sy': 0.012, 'scaleSpeed': 1.5})
    L.add('sash', 'mantle', at=(0, -85), pivot=(0.5, 0.05), parent='hip', idle={'rot': 0.03, 'rotSpeed': 1.9, 'phase': 0.7})
    L.add('torso', 'torso', at=(0, -146), pivot=(0.5, 0.92), parent='hip')
    L.add('head', 'head', at=(0, -210), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.6})
    L.add('halo', 'halo', at=(0, -238), parent='head', behind=True, alpha=0.95, flash=False, idle={'alpha': 0.15, 'alphaSpeed': 2.0, 'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 1.7}, scale=1.45)
    L.add('halo_inner', 'halo_inner', at=(0, -224), parent='head', behind=True, alpha=0.9, add=True, flash=False, idle={'alpha': 0.25, 'alphaSpeed': 2.8, 'rot': 0.03, 'rotSpeed': 1.1, 'phase': 1})
    L.add('upper_arm_l', 'upper_arm_l', at=(-56, -155), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': -0.6})
    L.add('forearm_l', 'forearm_l', at=(-58, -120), pivot=(0.5, 0.1), parent='upper_arm_l', idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': -1.0})
    L.add('hand_l', 'hand_l', at=(-58, -88), pivot=(0.5, 0.15), parent='forearm_l')
    L.add('upper_arm_r', 'upper_arm_r', at=(58, -155), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 0.6})
    L.add('forearm_r', 'forearm_r', at=(60, -120), pivot=(0.5, 0.1), parent='upper_arm_r', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 1.0})
    L.add('staff', 'staff', at=(66, -205), pivot=(0.5, 0.75), parent='forearm_r', behind=True, idle={'rot': 0.015, 'rotSpeed': 1.2, 'phase': 0.5})
    L.add('pole', 'pole', at=(66, -80), pivot=(0.5, 0.05), parent='staff', scale=1.15, behind=True)
    L.add('hand_r', 'hand_r', at=(62, -86), pivot=(0.5, 0.15), parent='forearm_r')
    return L, L.finish(height=423, width=366, center=(0, -140), radius=(110, 140))
