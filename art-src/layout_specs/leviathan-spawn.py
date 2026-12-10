from layout_core import Layout, layout


@layout
def leviathan_spawn():
    L = Layout('leviathan-spawn', unit=1.5, hover=0)
    L.add('hip', None, at=(30, -40), idle={'y': 2, 'moveSpeed': 1.3})
    L.add('wing_r', 'wing_r', at=(78, -70), parent='hip', behind=True, rot=-1.1, pivot=(0.15, 0.15),
          idle={'rot': 0.05, 'rotSpeed': 1.6, 'phase': 0.4})
    L.add('wing_l', 'wing_l', at=(36, -86), parent='hip', behind=True, rot=-1.4, pivot=(0.15, 0.15), flip=True,
          idle={'rot': 0.05, 'rotSpeed': 1.6})
    L.add('fin_back_1', 'fin_back_1', at=(40, -112), parent='hip', behind=True, pivot=(0.2, 0.9), idle={'rot': 0.04, 'rotSpeed': 1.5, 'phase': 0.6})
    L.add('fin_back_2', 'fin_back_2', at=(104, -82), parent='hip', behind=True, pivot=(0.2, 0.9), idle={'rot': 0.04, 'rotSpeed': 1.5, 'phase': 1.2})
    L.add('tail', 'tail', at=(152, -62), pivot=(0.05, 0.5), parent='hip', idle={'rot': 0.035, 'rotSpeed': 1.4, 'phase': 1.4})
    L.add('seg_1', 'seg_1', at=(30, -46), parent='hip', idle={'y': 2.5, 'moveSpeed': 1.4, 'phase': 0.8})
    L.add('seg_2', 'seg_2', at=(-6, -88), pivot=(0.5, 0.9), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.2})
    L.add('seg_3', 'seg_3', at=(-9, -126), pivot=(0.5, 0.9), parent='seg_2', idle={'rot': 0.012, 'rotSpeed': 1.2, 'phase': 0.5})
    L.add('seg_4', 'seg_4', at=(-12, -158), pivot=(0.5, 0.9), parent='seg_3', idle={'rot': 0.012, 'rotSpeed': 1.2, 'phase': 1.0})
    L.add('fin_back_3', 'fin_back_3', at=(10, -170), parent='seg_3', behind=True, pivot=(0.2, 0.9), idle={'rot': 0.04, 'rotSpeed': 1.5, 'phase': 1.8})
    L.add('head', 'head', at=(-36, -190), pivot=(0.8, 0.8), parent='seg_4', flip=True, idle={'rot': 0.02, 'rotSpeed': 1.1, 'y': 2, 'moveSpeed': 1.4, 'phase': 2.0})
    return L, L.finish(height=364, width=501, center=(0, -182), radius=(125, 121))
