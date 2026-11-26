ID = 'vex-shadow-archer'
PARTS = {
    'head': dict(box=(300, 55, 425, 170)),
    'torso': dict(box=(448, 55, 560, 170)),
    'arm_l': dict(box=(580, 58, 660, 172)),
    'arm_r': dict(box=(690, 58, 775, 172)),
    'leg_l': dict(box=(335, 200, 415, 325)),
    'leg_r': dict(box=(480, 200, 555, 325)),
    'cape': dict(box=(575, 198, 800, 346), clear=[(636, 327, 735, 346)], holes=30),
    'bow': dict(box=(270, 355, 505, 460)),
    'quiver': dict(box=(505, 350, 600, 465)),
    'scarf': dict(box=(635, 365, 795, 465)),
}


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.62)
    L.add('cape', 'cape', at=(0, -192), pivot=(0.5, 0.08), scale=1.35, behind=True,
          idle={'rot': 0.012, 'rotSpeed': 1.3, 'sx': 0.01, 'scaleSpeed': 1.5})
    L.add('leg_l', 'leg_l', at=(-24, -92), pivot=(0.5, 0.05), scale=1.35, idle={'rot': 0.006, 'rotSpeed': 1.4})
    L.add('leg_r', 'leg_r', at=(24, -92), pivot=(0.5, 0.05), scale=1.35, idle={'rot': 0.006, 'rotSpeed': 1.4, 'phase': 3.1})
    L.add('torso', 'torso', at=(0, -216), pivot=(0.5, 0.92), scale=1.15)
    L.add('quiver', 'quiver', at=(-44, -290), pivot=(0.5, 0.6), parent='torso', behind=True, rot=0.3, scale=0.95,
          idle={'rot': 0.01, 'rotSpeed': 1.5, 'phase': 0.8})
    L.add('arm_l', 'arm_l', at=at_pivot(L, 'arm_l', (-54, -264), (0.72, 0.1), 1.1), pivot=(0.72, 0.1), parent='torso', rot=-0.22, scale=1.1,
          idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 2.0})
    L.add('head', 'head', at=(0, -322), pivot=(0.5, 0.95), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    L.add('arm_r', 'arm_r', at=at_pivot(L, 'arm_r', (54, -264), (0.78, 0.1), 1.1), pivot=(0.78, 0.1), parent='torso', rot=-0.15, scale=1.1,
          idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('weapon', 'bow', at=at_pivot(L, 'bow', (38, -166), (0.5, 0.5), 1.0), pivot=(0.5, 0.5), parent='arm_r', rot=-1.22, scale=1.0)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
