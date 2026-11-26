ID = 'seraphina-flamecaller'
PARTS = {
    'head': dict(box=(296, 62, 420, 166)),
    'torso': dict(box=(438, 64, 560, 173), tol=10, holes=None, page=(242, 232, 223), clear=[(430, 163, 570, 175), (438, 64, 476, 70), (526, 64, 560, 70)]),
    'arm_l': dict(box=(570, 62, 672, 163), tol=18, holes=None, page=(242, 232, 223)),
    'arm_r': dict(box=(678, 60, 788, 163), tol=28, holes=None, page=(242, 232, 223), clear=[(678, 60, 762, 68), (742, 60, 790, 67)]),
    'leg_l': dict(box=(345, 188, 412, 331)),
    'leg_r': dict(box=(450, 188, 520, 331)),
    'wing_l': dict(box=(516, 194, 670, 368), clear=[(505, 328, 557, 358), (602, 326, 745, 358)]),
    'wing_r': dict(box=(676, 194, 800, 368), clear=[(602, 326, 745, 358)]),
    'staff': dict(box=(326, 348, 524, 494)),
    'gem_a': dict(box=(692, 394, 742, 450), clear=[(702, 444, 742, 452)]),
    'gem_b': dict(box=(612, 380, 644, 420)),
    'gem_c': dict(box=(568, 430, 592, 468)),
    'gem_d': dict(box=(658, 455, 692, 482)),
}


def layout(Layout):
    U = 0.78
    L = Layout(ID, unit=U)
    S, A = {}, {}

    def put(name, img, target, pivot, scale=1.0, parent=None, **kw):
        """Places `img` with its pivot at the true design position `target`; compensates for scaled parents."""
        w, h = L.size[img]
        if parent:
            sp = S[parent]
            pa = L.abs[parent]
            pivot_abs = (pa[0] + (target[0] - A[parent][0]) / sp, pa[1] + (target[1] - A[parent][1]) / sp)
            local = scale / sp
        else:
            pivot_abs, local = target, scale
        at = (pivot_abs[0] - (pivot[0] - 0.5) * w * local, pivot_abs[1] - (pivot[1] - 0.5) * h * local)
        L.add(name, img, at=at, pivot=pivot, parent=parent, scale=local, **kw)
        S[name] = scale
        A[name] = target

    sway = {'rot': 0.012, 'rotSpeed': 1.5}
    put('wing_l', 'wing_l', (-20, -190), (0.95, 0.55), 1.25, behind=True, idle={'rot': 0.02, 'rotSpeed': 1.4})
    put('wing_r', 'wing_r', (20, -190), (0.05, 0.55), 1.25, behind=True, idle={'rot': 0.02, 'rotSpeed': 1.4, 'phase': 0.8})
    put('leg_l', 'leg_l', (-18, -163 + 8), (0.5, 0.05), 1.2, idle={'rot': 0.006, 'rotSpeed': 1.4})
    put('leg_r', 'leg_r', (18, -163 + 8), (0.5, 0.05), 1.2, idle={'rot': 0.006, 'rotSpeed': 1.4, 'phase': 3.1})
    put('torso', 'torso', (0, -75), (0.5, 0.9), 1.45)
    put('arm_l', 'arm_l', (55, -190), (0.3, 0.5), 1.15, parent='torso', rot=0.05, idle=dict(sway, phase=1.0))
    put('arm_r', 'arm_r', (-55, -190), (0.7, 0.5), 1.15, parent='torso', rot=-0.05, flip=True, idle=dict(sway, phase=2.0))
    put('weapon', 'staff', (-128, -198), (0.40, 0.33), 1.4, parent='arm_r', rot=0.77)
    put('head', 'head', (0, -200), (0.66, 0.92), 1.1, parent='torso',
        idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    for name, pos, rx, ry, spd, ph in (('gem_a', (122, -262), 10, 16, 1.1, 0.0), ('gem_b', (-70, -330), 12, 12, 1.4, 2.0),
                                        ('gem_c', (112, -140), 8, 12, 1.7, 4.0), ('gem_d', (-96, -110), 10, 8, 1.3, 1.0)):
        put(name, name, pos, (0.5, 0.5), 1.1, flash=False,
            idle={'orbitRx': rx * U, 'orbitRy': ry * U, 'orbitSpeed': spd, 'phase': ph, 'rot': 0.1, 'rotSpeed': 1.6})
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
