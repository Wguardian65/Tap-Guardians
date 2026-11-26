from layout_core import Layout, layout


@layout
def fen_stalker():
    L = Layout('fen-stalker', unit=3.8)
    L.add('hip', None, at=(0, -50), idle={'y': 0.7, 'moveSpeed': 1.7})
    L.add('tail_base', 'tail_base', at=(40, -62), pivot=(0.1, 0.6), parent='hip', behind=True, idle={'rot': 0.05, 'rotSpeed': 1.5})
    L.add('tail_tip', 'tail_tip', at=(66, -66), pivot=(0.05, 0.6), parent='tail_base', idle={'rot': 0.09, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('front_leg_r', 'front_leg_r', at=(-20, -25), pivot=(0.5, 0.15), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.7, 'phase': 3.14})
    L.add('rear_leg_r', 'rear_leg_r', at=(16, -27), pivot=(0.5, 0.15), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.7, 'phase': 0.0})
    L.add('torso', 'torso', at=(0, -62), pivot=(0.5, 0.8), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.8})
    L.add('spines', 'spines', at=(-10, -90), pivot=(0.5, 0.9), parent='torso', scale=0.8, behind=True, idle={'rot': 0.02, 'rotSpeed': 1.6, 'sy': 0.03, 'scaleSpeed': 1.9})
    L.add('front_leg_l', 'front_leg_l', at=(-24, -25), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.7, 'phase': 0.0})
    L.add('rear_leg_l', 'rear_leg_l', at=(12, -27), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.7, 'phase': 3.14})
    L.add('head', 'head', at=(-44, -68), pivot=(0.8, 0.7), parent='torso', flip=True, idle={'rot': 0.035, 'rotSpeed': 1.5, 'y': 0.8, 'moveSpeed': 1.8})
    return L, L.finish(height=395, width=578, center=(0, -51), radius=(160, 100))
