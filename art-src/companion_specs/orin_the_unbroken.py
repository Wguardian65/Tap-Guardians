ID = 'orin-the-unbroken'
PARTS = {
    'head': dict(box=(282, 60, 432, 180)),
    'torso': dict(box=(436, 56, 574, 182)),
    'arm_l': dict(box=(594, 56, 670, 176)),
    'arm_r': dict(box=(692, 56, 778, 178)),
    'leg_l': dict(box=(340, 198, 424, 336)),
    'leg_r': dict(box=(462, 198, 548, 336)),
    'cape': dict(box=(570, 208, 798, 333)),
    'axe': dict(box=(322, 358, 604, 478)),
    'ring': dict(box=(612, 358, 790, 474)),
}


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.68)
    L.add('ring', 'ring', at=(0, -205), behind=True, alpha=0.4, scale=1.45, flash=False,
          idle={'alpha': 0.08, 'alphaSpeed': 1.2, 'sx': 0.02, 'sy': 0.02, 'scaleSpeed': 1.2})
    L.add('cape', 'cape', at=(0, -194), pivot=(0.5, 0.08), behind=True, scale=1.25,
          idle={'rot': 0.012, 'rotSpeed': 1.3, 'sx': 0.01, 'scaleSpeed': 1.5})
    L.add('leg_l', 'leg_l', at=(-34, -87), pivot=(0.5, 0.05), scale=1.4, idle={'rot': 0.006, 'rotSpeed': 1.4})
    L.add('leg_r', 'leg_r', at=(34, -87), pivot=(0.5, 0.05), scale=1.4, idle={'rot': 0.006, 'rotSpeed': 1.4, 'phase': 3.1})
    L.add('torso', 'torso', at=(0, -210), pivot=(0.5, 0.92))
    L.add('arm_l', 'arm_l', at=(76, -198), pivot=(0.5, 0.1), parent='torso', rot=-0.05, scale=1.1,
          idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 2.0})
    L.add('arm_r', 'arm_r', at=(-76, -198), pivot=(0.5, 0.1), parent='torso', rot=0.06, scale=1.1,
          idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('head', 'head', at=(0, -308), pivot=(0.5, 0.92), parent='torso',
          idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    grip = (0.37, 0.5)
    L.add('weapon', 'axe', at=at_pivot(L, 'axe', (-86, -122), grip, 0.85), pivot=grip, parent='arm_r', rot=1.6, scale=0.85)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
