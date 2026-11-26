ID = 'nerith-tidecaller'
PARTS = {
    'head': dict(box=(303, 60, 424, 172), tol=22, page=(247, 242, 234), holes=None),
    'torso': dict(box=(436, 58, 571, 171), tol=24, page=(247, 242, 234)),
    'arm_l': dict(box=(580, 58, 692, 172), tol=22, page=(247, 242, 234), holes=None),
    'arm_r': dict(box=(692, 58, 786, 172), tol=22, page=(247, 242, 234), holes=None),
    'leg_l': dict(tol=22, page=(247, 242, 234), holes=None, box=(350, 202, 418, 334)),
    'leg_r': dict(tol=22, page=(247, 242, 234), holes=None, box=(470, 202, 538, 334)),
    'wing_l': dict(box=(544, 208, 674, 335)),
    'wing_r': dict(box=(674, 208, 802, 335)),
    'trident': dict(box=(312, 362, 578, 462)),
    'bubbles': dict(box=(577, 368, 786, 452), soft=True, fill=True),
}


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.76)
    L.add('bubbles', 'bubbles', at=(10, -200), behind=True, add=True, alpha=0.8, scale=1.55, flash=False,
          idle={'alpha': 0.15, 'alphaSpeed': 1.5, 'rot': 0.03, 'rotSpeed': 1.0, 'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 1.4})
    L.add('wing_l', 'wing_l', at=(-84, -228), pivot=(0.9, 0.35), behind=True, scale=1.15,
          idle={'rot': 0.04, 'rotSpeed': 1.5})
    L.add('wing_r', 'wing_r', at=(84, -228), pivot=(0.1, 0.35), behind=True, scale=1.15,
          idle={'rot': 0.04, 'rotSpeed': 1.5, 'phase': 1.6})
    L.add('torso', 'torso', at=(0, -176), pivot=(0.5, 0.92))
    L.add('arm_l', 'arm_l', at=at_pivot(L, 'arm_l', (46, -226), (0.2, 0.9)), pivot=(0.2, 0.9), parent='torso',
          idle={'rot': 0.014, 'rotSpeed': 1.5, 'phase': 2.0})
    L.add('arm_r', 'arm_r', at=at_pivot(L, 'arm_r', (-46, -226), (0.65, 0.1)), pivot=(0.65, 0.1), parent='torso',
          idle={'rot': 0.01, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('head', 'head', at=(0, -278), pivot=(0.5, 0.95), parent='torso',
          idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    L.add('leg_l', 'leg_l', at=(-17, -76), pivot=(0.5, 0.05), scale=1.2, idle={'rot': 0.006, 'rotSpeed': 1.4})
    L.add('leg_r', 'leg_r', at=(19, -76), pivot=(0.5, 0.05), scale=1.2, idle={'rot': 0.006, 'rotSpeed': 1.4, 'phase': 3.1})
    L.add('weapon', 'trident', at=at_pivot(L, 'trident', (-75, -146), (0.45, 0.64), 1.3), pivot=(0.45, 0.64),
          parent='arm_r', rot=-1.33, scale=1.3)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
