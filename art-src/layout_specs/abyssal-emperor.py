from layout_core import Layout, layout


@layout
def abyssal_emperor():
    L = Layout('abyssal-emperor', unit=1.15, hover=0)
    L.add('hip', None, at=(0, -40), idle={'y': 2.5, 'moveSpeed': 1.3})
    L.add('wing_l', 'wing_l', at=(-106, -240), parent='hip', behind=True, pivot=(0.9, 0.85), scale=1.4,
          idle={'rot': 0.05, 'rotSpeed': 1.5, 'sx': 0.02, 'scaleSpeed': 1.5})
    L.add('wing_r', 'wing_r', at=(106, -240), parent='hip', behind=True, pivot=(0.1, 0.85), scale=1.4,
          idle={'rot': 0.05, 'rotSpeed': 1.5, 'phase': 0.5, 'sx': 0.02, 'scaleSpeed': 1.5})
    L.add('tail', 'tail', at=(238, -50), pivot=(0.05, 0.5), parent='hip', scale=1.1, idle={'rot': 0.05, 'rotSpeed': 1.3, 'phase': 1.7})
    L.add('coil_back', 'torso_lower', at=(-88, -38), parent='hip', scale=1.4, idle={'y': 2, 'moveSpeed': 1.5, 'phase': 1.0, 'rot': 0.012, 'rotSpeed': 1.2})
    L.add('seg_4', 'seg_4', at=(148, -36), parent='hip', scale=1.4, idle={'rot': 0.02, 'rotSpeed': 1.2, 'phase': 1.2, 'y': 2, 'moveSpeed': 1.4})
    L.add('seg_3', 'seg_3', at=(118, -36), parent='hip', scale=1.4, idle={'rot': 0.02, 'rotSpeed': 1.2, 'phase': 0.8, 'y': 2, 'moveSpeed': 1.4})
    L.add('seg_2', 'seg_2', at=(84, -40), parent='hip', scale=1.4, idle={'rot': 0.02, 'rotSpeed': 1.2, 'phase': 0.4, 'y': 2, 'moveSpeed': 1.4})
    L.add('torso', 'torso', at=(0, -150), pivot=(0.5, 0.9), parent='hip', scale=1.5, idle={'sy': 0.014, 'sx': 0.008, 'scaleSpeed': 1.4})
    L.add('coil', 'seg_1', at=(0, -36), parent='hip', scale=1.5, idle={'y': 1.5, 'moveSpeed': 1.4, 'phase': 0.5})
    L.add('head', 'head', at=(0, -268), pivot=(0.5, 0.85), parent='hip', scale=1.4, idle={'rot': 0.03, 'rotSpeed': 1.0, 'y': 2, 'moveSpeed': 1.4})
    L.add('crown', 'crown', at=(0, -314), pivot=(0.5, 0.9), parent='hip', scale=1.3, idle={'rot': 0.02, 'rotSpeed': 1.0, 'y': 2, 'moveSpeed': 1.4, 'phase': 0.3})
    return L, L.finish(height=391, width=578, center=(0, -196), radius=(144, 130))
