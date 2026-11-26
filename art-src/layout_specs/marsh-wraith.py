from layout_core import Layout, layout


@layout
def marsh_wraith():
    L = Layout('marsh-wraith', unit=3.2, hover=34)
    L.add('hip', None, at=(0, -70), idle={'y': 1.5, 'moveSpeed': 1.4})
    L.add('tail_b', 'tail', at=(14, -36), pivot=(0.5, 0.0), parent='hip', flip=True, rot=-1.5, alpha=0.7, flash=False, idle={'rot': 0.08, 'rotSpeed': 1.3, 'phase': 1.4, 'alpha': 0.1, 'alphaSpeed': 2.1})
    L.add('tail_a', 'tail', at=(-4, -34), pivot=(0.5, 0.0), parent='hip', rot=1.5, alpha=0.85, flash=False, idle={'rot': 0.08, 'rotSpeed': 1.4, 'alpha': 0.12, 'alphaSpeed': 1.9})
    L.add('tentacles', 'tentacles', at=(0, -40), parent='hip', alpha=0.9, idle={'sx': 0.04, 'sy': 0.03, 'scaleSpeed': 1.3, 'rot': 0.02, 'rotSpeed': 1.0})
    L.add('torso', 'torso', at=(0, -86), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.008, 'scaleSpeed': 1.7})
    L.add('arm_l', 'arm_l', at=(-30, -92), pivot=(0.8, 0.1), parent='torso', idle={'rot': 0.06, 'rotSpeed': 1.4})
    L.add('arm_r', 'arm_r', at=(30, -92), pivot=(0.2, 0.1), parent='torso', idle={'rot': 0.06, 'rotSpeed': 1.4, 'phase': 1.2})
    L.add('chains', 'chains', at=(0, -78), parent='torso', scale=0.8, idle={'rot': 0.04, 'rotSpeed': 2.0})
    L.add('hood', 'hood', at=(0, -104), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.025, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5})
    L.add('splash', 'splash', at=(0, -4), alpha=0.7, add=True, flash=False, idle={'alpha': 0.2, 'alphaSpeed': 1.7, 'sx': 0.05, 'scaleSpeed': 1.4})
    return L, L.finish(height=394, width=339, center=(0, -61), radius=(90, 130))
