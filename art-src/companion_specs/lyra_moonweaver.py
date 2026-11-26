ID = 'lyra-moonweaver'
PARTS = {
    'head': dict(box=(231, 48, 358, 147)),
    'torso': dict(box=(370, 48, 458, 146)),
    'arm_l': dict(box=(468, 52, 562, 146)),
    'arm_r': dict(box=(565, 50, 622, 146)),
    'leg_l': dict(box=(270, 168, 322, 277)),
    'leg_r': dict(box=(372, 168, 414, 277)),
    'cape': dict(box=(462, 168, 628, 283)),
    'staff': dict(box=(254, 298, 318, 406)),
    'moon': dict(box=(386, 312, 462, 388), tol=16, holes=None, erode=0),
    'sparks': dict(box=(500, 308, 640, 392), soft=True),
}


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.7)
    L.add('cape', 'cape', at=(0, -62), pivot=(0.5, 0.08), behind=True, scale=1.4,
          idle={'rot': 0.012, 'rotSpeed': 1.3, 'sx': 0.01, 'scaleSpeed': 1.5})
    L.add('leg_l', 'leg_l', at=(-17, -80), pivot=(0.5, 0.05), scale=1.5, idle={'rot': 0.008, 'rotSpeed': 1.4})
    L.add('leg_r', 'leg_r', at=(19, -80), pivot=(0.5, 0.05), scale=1.5, idle={'rot': 0.008, 'rotSpeed': 1.4, 'phase': 3.1})
    L.add('torso', 'torso', at=(0, -172), pivot=(0.5, 0.92), scale=1.2)
    L.add('arm_r', 'arm_r', at=(-56, -168), pivot=(0.5, 0.1), parent='torso', scale=1.2, rot=0.2,
          idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0})
    L.add('weapon', 'staff', at=(-84, -150), pivot=(0.5, 0.5), parent='arm_r', behind=True, rot=0.15, scale=2.1)
    L.add('head', 'head', at=(0, -262), pivot=(0.5, 0.9), parent='torso', scale=1.15,
          idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    L.add('arm_l', 'arm_l', at=(58, -172), pivot=(0.5, 0.1), parent='torso', scale=1.2,
          idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 2.0})
    L.add('moon', 'moon', at=(92, -222), flash=False, scale=0.75, parent='arm_l',
          idle={'y': 3, 'moveSpeed': 1.4})
    L.add('sparks', 'sparks', at=(92, -222), add=True, flash=False, alpha=0.7, scale=0.8, parent='arm_l',
          idle={'rot': 0.05, 'rotSpeed': 1.2, 'alpha': 0.2, 'alphaSpeed': 2.0, 'sx': 0.04, 'sy': 0.04, 'scaleSpeed': 1.6})
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
