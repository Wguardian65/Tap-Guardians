from layout_core import Layout, layout


@layout
def sand_serpent():
    L = Layout('sand-serpent', unit=1.35)
    L.add('hip', None, at=(0, -43), idle={'y': 2.5, 'moveSpeed': 1.3})
    L.add('wing_a', 'wing_a', at=(-78, -178), pivot=(0.9, 0.15), parent='hip', scale=0.85, behind=True, idle={'rot': 0.05, 'rotSpeed': 1.5})
    L.add('wing_c', 'wing_c', at=(-70, -108), pivot=(0.9, 0.15), parent='hip', scale=0.8, behind=True, idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 1.2})
    L.add('wing_b', 'wing_b', at=(68, -172), pivot=(0.1, 0.2), parent='hip', flip=True, scale=0.95, behind=True, idle={'rot': 0.05, 'rotSpeed': 1.5, 'phase': 2.0})
    L.add('tail', 'tail', at=(80, -60), pivot=(0.3, 0.1), parent='hip', behind=True, idle={'rot': 0.07, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('tail_fin', 'tail_fin', at=(98, -48), pivot=(0.2, 0.5), parent='tail', behind=True, scale=0.6, idle={'rot': 0.06, 'rotSpeed': 1.6, 'phase': 1.8})
    for i, (img, y, dx, sc) in enumerate((('seg_1', -100, 18, 1.0), ('seg_2', -150, 14, 1.0), ('seg_3', -198, 13, 1.0))):
        for side, sx in (('l', -1), ('r', 1)):
            L.add(f'neck_{i + 1}_{side}', img, at=(sx * dx, y), parent='hip', flip=side == 'r', scale=sc, idle={'x': 3, 'moveSpeed': 1.3, 'phase': 0.7 * i, 'y': 1.5})
    L.add('head', 'head', at=(0, -250), pivot=(0.5, 0.85), parent='hip', idle={'rot': 0.04, 'rotSpeed': 1.1, 'x': 3.5, 'moveSpeed': 1.3, 'phase': 1.6, 'y': 2})
    L.add('ear_fin_l', 'ear_fin_a', at=(-42, -292), pivot=(0.8, 0.9), parent='head', behind=True, rot=-0.3, idle={'rot': 0.06, 'rotSpeed': 1.7})
    L.add('ear_fin_r', 'ear_fin_b', at=(42, -292), pivot=(0.2, 0.9), parent='head', behind=True, rot=0.3, idle={'rot': 0.06, 'rotSpeed': 1.7, 'phase': 1})
    L.add('cheek_fin_l', 'jaw_fin', at=(-56, -238), pivot=(0.9, 0.5), parent='head', behind=True, scale=0.8, rot=-0.2, idle={'rot': 0.05, 'rotSpeed': 1.6})
    L.add('cheek_fin_r', 'jaw_fin', at=(56, -238), pivot=(0.1, 0.5), parent='head', behind=True, scale=0.8, rot=0.2, flip=True, idle={'rot': 0.05, 'rotSpeed': 1.6, 'phase': 1})
    L.add('coil_l', 'coil', at=(-38, -43), parent='hip', idle={'sy': 0.01, 'scaleSpeed': 1.4})
    L.add('coil_r', 'coil', at=(38, -43), parent='hip', flip=True, idle={'sy': 0.01, 'scaleSpeed': 1.4, 'phase': 0.8})
    return L, L.finish(height=416, width=370, center=(0, -160), radius=(110, 150))
