from layout_core import Layout, layout


@layout
def frozen_knight():
    L = Layout('frozen-knight', unit=1.4)
    L.add('hip', None, at=(0, -138), idle={'y': 2, 'moveSpeed': 1.4})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'leg_{side}', f'leg_{side}', at=(sx * 30, -108), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.016, 'rotSpeed': 1.5, 'phase': 0.0 if side == 'l' else 3.14})
        L.add(f'foot_{side}', f'foot_{side}', at=(sx * 32, -40), pivot=(0.5, 0.2), parent=f'leg_{side}', scale=1.4)
    L.add('cape_l', 'cape_l', at=(-64, -168), pivot=(0.6, 0.05), parent='hip', behind=True, idle={'rot': 0.035, 'rotSpeed': 1.3, 'sy': 0.01, 'scaleSpeed': 1.4})
    L.add('cape_r', 'cape_r', at=(64, -168), pivot=(0.4, 0.05), parent='hip', behind=True, idle={'rot': 0.035, 'rotSpeed': 1.3, 'phase': 1.7, 'sy': 0.01, 'scaleSpeed': 1.4})
    L.add('shard_l', 'shard', at=(-58, -226), parent='hip', behind=True, idle={'rot': 0.03, 'rotSpeed': 1.6})
    L.add('shard_r', 'shard', at=(58, -226), parent='hip', behind=True, flip=True, idle={'rot': 0.03, 'rotSpeed': 1.6, 'phase': 1.2})
    L.add('torso', 'torso', at=(0, -182), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    for i, (img, x) in enumerate((('icicle_1', -24), ('icicle_2', 0), ('icicle_3', 24))):
        L.add(f'tasset_{i}', img, at=(x, -126), pivot=(0.5, 0.05), parent='hip', idle={'rot': 0.05, 'rotSpeed': 1.7, 'phase': i * 1.1})
    L.add('upper_arm_l', 'upper_arm_l', at=(-68, -178), pivot=(0.5, 0.1), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.4})
    L.add('axe', 'axe', at=(-74, -90), parent='upper_arm_l', scale=1.2, idle={'rot': 0.02, 'rotSpeed': 1.4})
    L.add('hand_l', 'hand_l', at=(-72, -118), pivot=(0.5, 0.15), parent='upper_arm_l')
    L.add('upper_arm_r', 'upper_arm_r', at=(68, -178), pivot=(0.5, 0.1), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 1.5})
    L.add('shield', 'shield', at=(66, -132), parent='upper_arm_r', idle={'rot': 0.02, 'rotSpeed': 1.4, 'phase': 1.5})
    L.add('hand_r', 'hand_r', at=(72, -116), pivot=(0.5, 0.15), parent='upper_arm_r')
    L.add('helmet', 'helmet', at=(0, -246), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.4})
    return L, L.finish(height=400, width=300, center=(0, -146), radius=(100, 140))
