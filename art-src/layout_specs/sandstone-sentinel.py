from layout_core import Layout, layout


@layout
def sandstone_sentinel():
    L = Layout('sandstone-sentinel', unit=1.4)
    L.add('hip', None, at=(0, -112), idle={'y': 2.5, 'moveSpeed': 1.4})
    L.add('thigh_l', 'thigh_l', at=(-30, -88), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.4})
    L.add('shin_l', 'shin_l', at=(-30, -52), pivot=(0.5, 0.1), parent='thigh_l')
    L.add('foot_l', 'foot_l', at=(-30, -18), pivot=(0.5, 0.2), parent='shin_l')
    L.add('thigh_r', 'thigh_r', at=(30, -89), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.4})
    L.add('foot_r', 'foot_r', at=(30, -34), pivot=(0.5, 0.1), parent='thigh_r', idle={'rot': 0.016, 'rotSpeed': 1.4, 'phase': 1.0})
    L.add('torso', 'torso', at=(0, -149), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('crystal_large', 'crystal_large', at=(-62, -214), pivot=(0.5, 0.9), parent='torso', behind=True, alpha=0.95, flash=False, idle={'alpha': 0.12, 'alphaSpeed': 2.2, 'sy': 0.03, 'scaleSpeed': 2.0})
    L.add('crystal_medium', 'crystal_medium', at=(-88, -192), pivot=(0.5, 0.9), parent='torso', behind=True, alpha=0.95, flash=False, idle={'rot': 0.04, 'rotSpeed': 1.7, 'alpha': 0.1, 'alphaSpeed': 2.8})
    L.add('crystal_tall', 'crystal_tall', at=(60, -214), pivot=(0.5, 0.9), parent='torso', behind=True, alpha=0.95, flash=False, idle={'alpha': 0.12, 'alphaSpeed': 2.4, 'phase': 1.2, 'sy': 0.03, 'scaleSpeed': 2.2})
    L.add('crystal_small_a', 'crystal_small_a', at=(86, -195), pivot=(0.5, 0.9), parent='torso', behind=True, alpha=0.95, flash=False, idle={'rot': 0.05, 'rotSpeed': 1.9, 'phase': 0.8})
    L.add('head', 'head', at=(0, -230), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.025, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.6})
    L.add('upper_arm_l', 'upper_arm_l', at=(-72, -160), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': -0.6})
    L.add('forearm_l', 'forearm_l', at=(-75, -122), pivot=(0.5, 0.1), parent='upper_arm_l', idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': -1.0})
    L.add('hand_l', 'hand_l', at=(-75, -86), pivot=(0.5, 0.15), parent='forearm_l')
    L.add('upper_arm_r', 'upper_arm_r', at=(72, -160), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.6})
    L.add('forearm_r', 'forearm_r', at=(75, -116), pivot=(0.5, 0.1), parent='upper_arm_r', idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 1.0})
    L.add('hand_r', 'hand_r', at=(75, -84), pivot=(0.5, 0.15), parent='forearm_r')
    L.add('shield', 'shield', at=(98, -112), parent='forearm_r', idle={'rot': 0.02, 'rotSpeed': 1.3, 'phase': 0.8})
    L.add('tasset', 'tasset', at=(0, -80), pivot=(0.5, 0.05), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.6, 'phase': 0.5})
    return L, L.finish(height=393, width=333, center=(0, -140), radius=(110, 140))
