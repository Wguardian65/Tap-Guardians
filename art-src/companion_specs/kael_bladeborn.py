ID = 'kael-bladeborn'
PARTS = {
    'head': dict(box=(328, 60, 408, 172)),
    'torso': dict(box=(452, 52, 552, 172)),
    'arm_l': dict(box=(588, 58, 668, 172)),
    'arm_r': dict(box=(688, 58, 768, 172)),
    'leg_l': dict(box=(345, 198, 420, 316)),
    'leg_r': dict(box=(478, 198, 548, 316)),
    'cape': dict(box=(584, 204, 792, 316)),
    'shield': dict(box=(328, 350, 418, 470)),
    'sword': dict(box=(444, 348, 612, 476)),
    'sun': dict(box=(638, 352, 782, 468), soft=True, fill=True),
}


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.74)
    L.add('sun', 'sun', at=(0, -205), behind=True, add=True, alpha=0.5, scale=1.9, flash=False,
          idle={'alpha': 0.18, 'alphaSpeed': 1.6, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.6})
    L.add('cape', 'cape', at=(0, -178), pivot=(0.5, 0.08), behind=True, idle={'rot': 0.012, 'rotSpeed': 1.3, 'sx': 0.01, 'scaleSpeed': 1.5})
    L.add('leg_l', 'leg_l', at=(-25, -71), pivot=(0.5, 0.05), scale=1.15, idle={'rot': 0.008, 'rotSpeed': 1.4})
    L.add('leg_r', 'leg_r', at=(25, -71), pivot=(0.5, 0.05), scale=1.15, idle={'rot': 0.008, 'rotSpeed': 1.4, 'phase': 3.1})
    L.add('torso', 'torso', at=(0, -188), pivot=(0.5, 0.92))
    L.add('arm_r', 'arm_r', at=(56, -194), pivot=(0.5, 0.1), parent='torso', rot=0.1, idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('shield', 'shield', at=(66, -176), pivot=(0.5, 0.2), parent='arm_r', idle={'rot': 0.01, 'rotSpeed': 1.5, 'phase': 1.2})
    L.add('head', 'head', at=(0, -288), pivot=(0.5, 0.95), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    L.add('arm_l', 'arm_l', at=(-56, -194), pivot=(0.5, 0.1), parent='torso', rot=-0.08, idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 2.0})
    L.add('weapon', 'sword', at=at_pivot(L, 'sword', (-60, -140), (0.85, 0.18), 0.8), pivot=(0.85, 0.18), parent='arm_l', rot=-0.7, scale=0.8)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
