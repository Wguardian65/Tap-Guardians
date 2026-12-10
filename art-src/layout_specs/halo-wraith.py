from layout_core import Layout, layout


@layout
def halo_wraith():
    L = Layout('halo-wraith', unit=3.4, hover=30)
    L.add('hip', None, at=(0, -50), idle={'y': 1.4, 'moveSpeed': 1.4})
    L.add('light', 'light_fx', at=(0, -70), parent='hip', behind=True, alpha=0.65, add=True, flash=False, scale=1.7, idle={'alpha': 0.25, 'alphaSpeed': 2.0, 'sx': 0.06, 'sy': 0.06, 'scaleSpeed': 2.0})
    L.add('torso', 'torso', at=(0, -56), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.008, 'scaleSpeed': 1.7})
    L.add('lower_wraith', 'lower_wraith', at=(-9, -24), pivot=(0.5, 0.1), parent='hip', scale=1.5, alpha=0.95, idle={'rot': 0.04, 'rotSpeed': 1.2, 'sx': 0.03, 'scaleSpeed': 1.5, 'alpha': 0.08, 'alphaSpeed': 1.8})
    L.add('arm_l', 'arm_l', at=(-31, -56), pivot=(0.6, 0.08), parent='torso', idle={'rot': 0.05, 'rotSpeed': 1.4})
    L.add('arm_r', 'arm_r', at=(32, -58), pivot=(0.4, 0.08), parent='torso', idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 1.2})
    L.add('hood', 'hood', at=(0, -91), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.025, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5})
    L.add('halo_top', 'ring_r', at=(0, -112), parent='hood', add=True, alpha=0.95, flash=False, scale=0.95, idle={'sx': 0.04, 'sy': 0.08, 'scaleSpeed': 1.5, 'alpha': 0.1, 'alphaSpeed': 2.2})
    L.add('halo_l', 'ring_l', at=(-60, -62), parent='torso', rot=-1.3, add=True, alpha=0.95, flash=False, scale=1.25, idle={'rot': 0.05, 'rotSpeed': 1.1, 'sy': 0.06, 'scaleSpeed': 1.3, 'alpha': 0.1, 'alphaSpeed': 2.0, 'phase': 0.5})
    L.add('halo_r', 'ring_r', at=(60, -62), parent='torso', rot=1.3, add=True, alpha=0.95, flash=False, scale=1.25, idle={'rot': 0.05, 'rotSpeed': 1.1, 'sy': 0.06, 'scaleSpeed': 1.3, 'alpha': 0.1, 'alphaSpeed': 2.0, 'phase': 2.0})
    return L, L.finish(height=418, width=524, center=(0, -62), radius=(130, 120))
