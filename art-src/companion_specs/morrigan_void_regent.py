ID = 'morrigan-void-regent'
PG = (252, 252, 253)
PARTS = {
    'head': dict(box=(268, 63, 428, 181), page=PG, tol=14, clear=[(268, 100, 282, 150)]),
    'torso': dict(box=(430, 63, 562, 181), page=PG, tol=14),
    'arm_l': dict(box=(564, 62, 682, 182), page=PG, tol=14),
    'arm_r': dict(box=(684, 62, 788, 182), page=PG, tol=14),
    'leg_l': dict(box=(300, 212, 418, 346), page=PG, tol=14),
    'leg_r': dict(box=(424, 212, 542, 346), page=PG, tol=14),
    'cape': dict(box=(554, 204, 792, 346), page=PG, tol=14),
    'staff': dict(box=(296, 374, 424, 512), page=PG, tol=14, clear=[(296, 420, 336, 480)]),
    'rift': dict(box=(430, 384, 602, 510), page=PG, soft=True, fill=True),
    'shards': dict(box=(608, 378, 798, 508), page=PG, soft=True),
}


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.66)
    D = -22
    L.add('shards', 'shards', at=(0, -215), behind=True, add=True, alpha=0.7, scale=1.7, flash=False,
          idle={'alpha': 0.15, 'alphaSpeed': 1.5, 'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 1.4, 'y': 2.0, 'moveSpeed': 1.2})
    L.add('cape', 'cape', at=(0, -190), pivot=(0.5, 0.08), behind=True, idle={'rot': 0.01, 'rotSpeed': 1.3, 'sx': 0.01, 'scaleSpeed': 1.5})
    L.add('leg_l', 'leg_l', at=(-22, -80), pivot=(0.5, 0.05), scale=1.14, idle={'rot': 0.006, 'rotSpeed': 1.4})
    L.add('leg_r', 'leg_r', at=(22, -80), pivot=(0.5, 0.05), scale=1.14, idle={'rot': 0.006, 'rotSpeed': 1.4, 'phase': 3.1})
    L.add('skirt', 'cape', at=(0, -120), pivot=(0.5, 0.05), scale=0.6, idle={'rot': 0.008, 'rotSpeed': 1.5, 'sx': 0.01, 'scaleSpeed': 1.6})
    L.add('torso', 'torso', at=(0, -188 + D), pivot=(0.5, 0.92), scale=1.05)
    L.add('head', 'head', at=(0, -292 + D), pivot=(0.5, 0.9), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    L.add('arm_r', 'arm_r', at=(-82, -206 + D), pivot=(0.8, 0.15), parent='torso', rot=0.05, idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('weapon', 'staff', at=at_pivot(L, 'staff', (-106, -172 + D), (0.55, 0.45), 1.9), pivot=(0.55, 0.45), parent='arm_r', rot=0.2, scale=1.9)
    L.add('arm_l', 'arm_l', at=(86, -218 + D), pivot=(0.15, 0.5), parent='torso', rot=-0.03, idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 2.0})
    L.add('rift', 'rift', at=(127, -286 + D), parent='arm_l', add=True, alpha=0.85, scale=0.5, flash=False,
          idle={'spin': 0.6, 'alpha': 0.12, 'alphaSpeed': 1.8, 'sx': 0.04, 'sy': 0.04, 'scaleSpeed': 1.6})
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
