ID = 'sylvara-thornwarden'
PARTS = {
    'head': dict(box=(302, 60, 432, 181), clear=[(295, 55, 440, 63)], holes=None),
    'torso': dict(box=(438, 58, 578, 181)),
    'arm_l': dict(box=(580, 60, 699, 178)),
    'arm_r': dict(box=(699, 64, 795, 178), tol=28, holes=None),
    'leg_l': dict(box=(335, 212, 398, 353)),
    'leg_r': dict(box=(452, 212, 505, 352), clear=[(440, 349, 510, 356)]),
    'wing_l': dict(box=(525, 205, 662, 372), soft=True, clear=[(520, 340, 540, 375), (582, 350, 662, 372)]),
    'wing_r': dict(box=(662, 205, 800, 372), soft=True, clear=[(662, 350, 740, 372)]),
    'staff': dict(box=(325, 378, 480, 505)),
    'leaves': dict(box=(520, 392, 775, 500), soft=True),
}


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.7)
    world = {}

    def put(name, img, target, pivot, scale=1.0, parent=None, **kw):
        """Places a part so that its pivot sits at `target` and it shows at `scale` in the rest pose, even when the
        parent chain is scaled (children inherit the parent's scale in the rig)."""
        w, h = L.size[img]
        if parent:
            q, ps, fake = world[parent]
            pivot_abs = (fake[0] + (target[0] - q[0]) / ps, fake[1] + (target[1] - q[1]) / ps)
            local = scale / ps
        else:
            ps = 1.0
            pivot_abs = target
            local = scale
        at = (pivot_abs[0] - (pivot[0] - 0.5) * w * local, pivot_abs[1] - (pivot[1] - 0.5) * h * local)
        L.add(name, img, at=at, pivot=pivot, parent=parent, scale=local, **kw)
        world[name] = (target, scale, pivot_abs)

    put('wing_l', 'wing_l', (-14, -262), (0.97, 0.55), 1.4, behind=True, add=True, alpha=0.85, flash=False,
        idle={'rot': 0.04, 'rotSpeed': 1.6})
    put('wing_r', 'wing_r', (14, -262), (0.03, 0.55), 1.4, behind=True, add=True, alpha=0.85, flash=False,
        idle={'rot': 0.04, 'rotSpeed': 1.6, 'phase': 3.1})
    put('leg_l', 'leg_l', (-22, -174), (0.5, 0.05), 1.25, idle={'rot': 0.006, 'rotSpeed': 1.4})
    put('leg_r', 'leg_r', (22, -174), (0.5, 0.05), 1.25, idle={'rot': 0.006, 'rotSpeed': 1.4, 'phase': 3.1})
    put('torso', 'torso', (0, -28 - 0.1 * 117 * 1.75), (0.5, 0.9), 1.75)
    put('arm_l', 'arm_l', (48, -219), (0.12, 0.38), 1.1, parent='torso', idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 2.0})
    put('arm_r', 'arm_r', (-48, -219), (0.88, 0.1), 1.1, parent='torso', idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0})
    put('head', 'head', (0, -228), (0.5, 0.95), 0.95, parent='torso',
        idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    put('weapon', 'staff', (-119, -148), (0.67, 0.65), 2.1, parent='arm_r', rot=0.84)
    put('leaves', 'leaves', (0, -135), (0.5, 0.5), 1.1, add=True, alpha=0.65, flash=False,
        idle={'alpha': 0.2, 'alphaSpeed': 1.4, 'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 1.2})
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
