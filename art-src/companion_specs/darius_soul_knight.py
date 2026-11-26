ID = 'darius-soul-knight'
PARTS = {
    'head': dict(box=(300, 58, 440, 178)),
    'torso': dict(box=(445, 55, 585, 178), clear=[(445, 169, 585, 178)]),
    'arm_l': dict(box=(588, 58, 678, 178)),
    'arm_r': dict(box=(695, 58, 785, 178)),
    'leg_l': dict(box=(325, 200, 425, 338)),
    'leg_r': dict(box=(455, 200, 545, 338)),
    'cape': dict(box=(572, 200, 795, 336)),
    'sword': dict(box=(274, 364, 446, 502), clear=[(270, 360, 286, 456), (428, 432, 460, 510)]),
    'wings': dict(box=(430, 372, 628, 506), soft=True, tol=50, clear=[(428, 360, 452, 398)]),
    'orbs': dict(box=(634, 370, 798, 500), soft=True, fill=True, tol=50),
}


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.74)
    U = L.unit
    L.add('wings', 'wings', at=(0, -235), behind=True, add=True, alpha=0.8, scale=1.3, flash=False, pivot=(0.5, 0.5),
          idle={'alpha': 0.12, 'alphaSpeed': 1.4, 'sx': 0.015, 'sy': 0.015, 'scaleSpeed': 1.3})
    L.add('orbs', 'orbs', at=(0, -205), behind=True, add=True, alpha=0.8, scale=2.4, flash=False,
          idle={'alpha': 0.15, 'alphaSpeed': 1.8, 'x': 3, 'y': 2, 'moveSpeed': 0.9, 'rot': 0.04, 'rotSpeed': 0.8})
    L.add('cape', 'cape', at=(0, -158), pivot=(0.5, 0.08), behind=True, scale=1.25,
          idle={'rot': 0.012, 'rotSpeed': 1.3, 'sx': 0.01, 'scaleSpeed': 1.5})
    L.add('leg_l', 'leg_l', at=(-26, -70), pivot=(0.5, 0.05), scale=1.1, idle={'rot': 0.008, 'rotSpeed': 1.4})
    L.add('leg_r', 'leg_r', at=(26, -70), pivot=(0.5, 0.05), scale=1.1, idle={'rot': 0.008, 'rotSpeed': 1.4, 'phase': 3.1})
    L.add('torso', 'torso', at=(0, -190), pivot=(0.5, 0.92))
    L.add('arm_r', 'arm_r', at=(-50, -200), pivot=(0.5, 0.1), parent='torso', rot=-0.4, idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('head', 'head', at=(0, -285), pivot=(0.5, 0.95), parent='torso',
          idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    L.add('arm_l', 'arm_l', at=(50, -200), pivot=(0.5, 0.1), parent='torso', rot=0.4, idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 2.0})
    L.add('weapon', 'sword', at=at_pivot(L, 'sword', (44.6, -139.6), (0.8, 0.2), 1.0), pivot=(0.8, 0.2), parent='arm_l', rot=-1.185, scale=1.0)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
