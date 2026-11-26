from layout_core import Layout, layout


@layout
def frozen_sovereign():
    L = Layout('frozen-sovereign', unit=1.45, hover=10)
    L.add('hip', None, at=(0, -130), idle={'y': 2.5, 'moveSpeed': 1.3})
    L.add('halo', 'snowflake', at=(0, -230), parent='hip', behind=True, scale=2.5, alpha=0.38, add=True, flash=False, idle={'spin': 0.25, 'alpha': 0.15, 'alphaSpeed': 1.6})
    L.add('staff', 'staff', at=(84, -150), pivot=(0.5, 0.95), parent='hip', scale=1.35, idle={'rot': 0.01, 'rotSpeed': 1.2})
    L.add('robe_side_l', 'robe_side_l', at=(-80, -80), pivot=(0.7, 0.05), parent='hip', scale=1.6, behind=True, idle={'rot': 0.03, 'rotSpeed': 1.2, 'sy': 0.01, 'scaleSpeed': 1.3})
    L.add('robe_side_r', 'robe_side_r', at=(80, -80), pivot=(0.3, 0.05), parent='hip', scale=1.6, behind=True, idle={'rot': 0.03, 'rotSpeed': 1.2, 'phase': 1.6, 'sy': 0.01, 'scaleSpeed': 1.3})
    L.add('skirt', 'skirt', at=(0, -76), pivot=(0.5, 0.05), parent='hip', scale=1.25, idle={'rot': 0.012, 'rotSpeed': 1.3, 'sx': 0.012, 'scaleSpeed': 1.5})
    L.add('torso', 'torso', at=(0, -178), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('arm_l', 'arm_l', at=(-62, -184), pivot=(0.6, 0.1), parent='torso', rot=0.2, idle={'rot': 0.04, 'rotSpeed': 1.3})
    L.add('arm_r', 'arm_r', at=(64, -184), pivot=(0.4, 0.1), parent='torso', rot=-0.3, idle={'rot': 0.04, 'rotSpeed': 1.3, 'phase': 1.4})
    L.add('head', 'head', at=(0, -246), pivot=(0.5, 0.8), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.0, 'y': 2, 'moveSpeed': 1.4})
    for i, (img, rx, ry, spd, ph) in enumerate((('icicle_1', 120, 24, 0.8, 0.0), ('icicle_2', 130, 26, 0.8, 2.1), ('icicle_3', 112, 22, 0.8, 4.2))):
        L.add(f'orbit_{i}', img, at=(0, -190), parent='hip', flash=False, idle={'orbitRx': rx, 'orbitRy': ry, 'orbitSpeed': spd, 'phase': ph, 'rot': 0.1, 'rotSpeed': 2})
    return L, L.finish(height=432, width=364, center=(0, -149), radius=(125, 150))
