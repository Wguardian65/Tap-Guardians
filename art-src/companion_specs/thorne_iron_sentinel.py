ID = 'thorne-iron-sentinel'
PARTS = {
    'head': dict(box=(312, 62, 412, 168)),
    'torso': dict(box=(426, 62, 566, 170)),
    'arm_l': dict(box=(584, 58, 668, 166)),
    'arm_r': dict(box=(690, 58, 778, 166)),
    'leg_l': dict(box=(344, 196, 424, 306)),
    'leg_r': dict(box=(460, 196, 546, 306)),
    'banner': dict(box=(612, 194, 752, 366), clear=[(636, 361, 760, 372)]),
    'shield': dict(box=(310, 332, 428, 470)),
    'hammer': dict(box=(440, 322, 590, 468)),
    'embers': dict(box=(608, 388, 780, 456), soft=True, fill=True),
}


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.73)
    L.add('embers', 'embers', at=(0, -250), behind=True, add=True, alpha=0.7, scale=1.7, flash=False,
          idle={'alpha': 0.2, 'alphaSpeed': 1.8, 'sx': 0.04, 'sy': 0.04, 'scaleSpeed': 1.4, 'rot': 0.03, 'rotSpeed': 1.0})
    L.add('banner', 'banner', at=(-50, -262), pivot=(0.15, 0.1), behind=True,
          idle={'rot': 0.015, 'rotSpeed': 1.3, 'sx': 0.01, 'scaleSpeed': 1.5})
    L.add('leg_l', 'leg_l', at=(-31, -65.5), pivot=(0.5, 0.05), scale=1.25, idle={'rot': 0.006, 'rotSpeed': 1.4})
    L.add('leg_r', 'leg_r', at=(31, -65.5), pivot=(0.5, 0.05), scale=1.25, idle={'rot': 0.006, 'rotSpeed': 1.4, 'phase': 3.1})
    L.add('torso', 'torso', at=(0, -178), pivot=(0.5, 0.92))
    L.add('arm_r', 'arm_r', at=(72, -162), pivot=(0.5, 0.1), parent='torso', rot=0.06,
          idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('shield', 'shield', at=(88, -134), pivot=(0.5, 0.2), parent='arm_r', scale=1.15,
          idle={'rot': 0.01, 'rotSpeed': 1.5, 'phase': 1.2})
    L.add('head', 'head', at=(0, -270), pivot=(0.5, 0.95), parent='torso',
          idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    L.add('arm_l', 'arm_l', at=(-72, -162), pivot=(0.5, 0.1), parent='torso', rot=-0.05,
          idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 2.0})
    L.add('weapon', 'hammer', at=at_pivot(L, 'hammer', (-94, -106), (0.45, 0.58), 0.98), pivot=(0.45, 0.58),
          parent='arm_l', rot=2.356, scale=0.98)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
