ID = 'brannoc-stormhound'
PARTS = {
    'head': dict(box=(315, 62, 418, 173)),
    'torso': dict(box=(446, 62, 560, 172)),
    'arm_l': dict(box=(584, 60, 676, 173)),
    'arm_r': dict(box=(698, 62, 778, 173)),
    'leg_l': dict(box=(334, 200, 412, 326)),
    'leg_r': dict(box=(476, 200, 544, 326)),
    'tail': dict(box=(600, 205, 780, 326), tol=22),
    'axe': dict(box=(304, 352, 556, 467)),
    'storm': dict(box=(572, 358, 776, 462), soft=True),
}


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.8)
    L.add('storm', 'storm', at=(-68, -170), behind=True, add=True, alpha=0.3, scale=1.0, flash=False,
          idle={'alpha': 0.14, 'alphaSpeed': 1.8, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.8})
    L.add('tail', 'tail', at=(52, -78), behind=True, flip=True, scale=1.0,
          idle={'rot': 0.03, 'rotSpeed': 1.4})
    L.add('leg_l', 'leg_l', at=(-28, -70), pivot=(0.5, 0.05), scale=1.15, idle={'rot': 0.008, 'rotSpeed': 1.4})
    L.add('leg_r', 'leg_r', at=(28, -70), pivot=(0.5, 0.05), scale=1.15, idle={'rot': 0.008, 'rotSpeed': 1.4, 'phase': 3.1})
    L.add('torso', 'torso', at=(0, -180), pivot=(0.5, 0.92))
    L.add('arm_r', 'arm_r', at=at_pivot(L, 'arm_r', (50, -205), (0.65, 0.1)), pivot=(0.65, 0.1), parent='torso', rot=-0.3, idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('head', 'head', at=(0, -262), pivot=(0.5, 0.95), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    L.add('arm_l', 'arm_l', at=(-52, -192), pivot=(0.5, 0.1), parent='torso', behind=True, rot=0.05, idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 2.0})
    L.add('weapon', 'axe', at=at_pivot(L, 'axe', (-72, -122), (0.42, 0.5), 0.75), pivot=(0.42, 0.5), parent='arm_l', rot=-1.45, scale=0.75)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
