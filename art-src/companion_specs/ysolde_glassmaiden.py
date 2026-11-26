ID = 'ysolde-glassmaiden'
PARTS = {
    'head': dict(box=(318, 67, 432, 184), tol=14, holes=None),
    'torso': dict(box=(438, 65, 542, 184), tol=14, holes=None),
    'arm_l': dict(box=(576, 63, 700, 184), tol=14, holes=None),
    'arm_r': dict(box=(700, 64, 800, 184), tol=14, holes=None),
    'leg_l': dict(box=(332, 214, 414, 348), tol=14, holes=None),
    'leg_r': dict(box=(450, 214, 530, 348), tol=14, holes=None),
    'wing_l': dict(box=(538, 210, 668, 352), tol=14),
    'wing_r': dict(box=(674, 210, 806, 352), tol=14),
    'staff': dict(box=(302, 378, 566, 498), tol=14, clear=[(302, 378, 330, 466)]),
    'shards': dict(box=(566, 384, 782, 500), soft=True, tol=14),
}


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.68)
    L.add('shards', 'shards', at=(0, -170), behind=True, add=True, alpha=0.8, scale=1.6, flash=False,
          idle={'alpha': 0.15, 'alphaSpeed': 1.4, 'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 1.3, 'rot': 0.02, 'rotSpeed': 0.8})
    L.add('wing_l', 'wing_l', at=at_pivot(L, 'wing_l', (-14, -250), (0.96, 0.62), 1.15), pivot=(0.96, 0.62), behind=True, scale=1.15,
          idle={'rot': 0.04, 'rotSpeed': 1.6})
    L.add('wing_r', 'wing_r', at=at_pivot(L, 'wing_r', (14, -250), (0.04, 0.62), 1.15), pivot=(0.04, 0.62), behind=True, scale=1.15,
          idle={'rot': 0.04, 'rotSpeed': 1.6, 'phase': 3.0})
    L.add('leg_l', 'leg_l', at=(-14, -80), pivot=(0.5, 0.05), scale=1.2, idle={'rot': 0.006, 'rotSpeed': 1.4})
    L.add('leg_r', 'leg_r', at=(15, -80), pivot=(0.5, 0.05), scale=1.2, idle={'rot': 0.006, 'rotSpeed': 1.4, 'phase': 3.1})
    L.add('torso', 'torso', at=(0, -206), pivot=(0.5, 0.92))
    L.add('arm_r', 'arm_r', at=(-44, -200), pivot=(0.62, 0.06), parent='torso', idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('weapon', 'staff', at=at_pivot(L, 'staff', (-80, -106), (0.33, 0.69), 1.0), pivot=(0.33, 0.69), parent='arm_r', rot=-1.22)
    L.add('arm_l', 'arm_l', at=(52, -248), pivot=(0.55, 0.62), parent='torso', idle={'rot': 0.014, 'rotSpeed': 1.5, 'phase': 2.0})
    L.add('head', 'head', at=(0, -312), pivot=(0.5, 0.95), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
