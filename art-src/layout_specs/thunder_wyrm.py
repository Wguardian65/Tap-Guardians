from layout_core import Layout, layout


@layout
def thunder_wyrm():
    L = Layout('thunder-wyrm', unit=1.0)
    L.add('hip', None, at=(0, -60), idle={'y': 3, 'moveSpeed': 1.2})
    # Each band hangs from the one above it, so a small turn at the neck travels down the coil as a wave.
    body_3 = L.add('body_3_n', None, at=(0, -72), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.1, 'phase': 3.2})
    L.add('tail', 'tail', at=(-176, -108), pivot=(0.92, 0.5), parent=body_3, flip=True, behind=True, idle={'rot': 0.07, 'rotSpeed': 1.5, 'phase': 3.6})
    L.add('body_3', 'body_3', at=(-12, -38.5), parent=body_3)
    body_2 = L.add('body_2_n', None, at=(0, -144), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.1, 'phase': 2.4})
    L.add('body_2', 'body_2', at=(0, -107), parent=body_2)
    body_1 = L.add('body_1_n', None, at=(0, -216), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.1, 'phase': 1.6})
    L.add('body_1', 'body_1', at=(4.5, -179), parent=body_1)
    L.add('fin_back_1', 'fin_back_1', at=(116, -206), pivot=(0.2, 0.9), parent=body_1, rot=0.5, behind=True, idle={'rot': 0.05, 'rotSpeed': 1.4})
    L.add('fin_back_2', 'fin_back_2', at=(104, -150), pivot=(0.2, 0.9), parent=body_1, rot=0.6, behind=True, idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 1})
    neck = L.add('neck_n', None, at=(0, -270), parent='hip', idle={'rot': 0.016, 'rotSpeed': 1.0, 'phase': 0.8})
    L.add('neck', 'neck', at=(4.5, -296), parent=neck)
    L.add('fin_head_l', 'fin_head_l', at=(-86, -326), pivot=(0.9, 0.3), parent=neck, scale=1.6, behind=True, idle={'rot': 0.05, 'rotSpeed': 1.6})
    L.add('fin_head_r', 'fin_head_r', at=(92, -322), pivot=(0.1, 0.3), parent=neck, scale=1.6, behind=True, idle={'rot': 0.05, 'rotSpeed': 1.6, 'phase': 1})
    L.add('horn_l', 'horn_l', at=(-50, -384), pivot=(0.8, 0.95), parent=neck, scale=1.1, behind=True, idle={'rot': 0.03, 'rotSpeed': 1.4})
    L.add('horn_r', 'horn_r', at=(46, -376), pivot=(0.2, 0.95), parent=neck, scale=1.1, behind=True, idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 1.2})
    L.add('head', 'head', at=(4, -340), pivot=(0.4, 0.85), parent=neck, scale=1.6, idle={'rot': 0.03, 'rotSpeed': 1.0, 'y': 2, 'moveSpeed': 1.3})
    L.add('crown', 'crown', at=(-8, -408), pivot=(0.5, 0.8), parent=neck, scale=0.85, idle={'y': 1.5, 'moveSpeed': 1.8})
    return L, L.finish(height=436, width=418, center=(0, -218), radius=(150, 170))
