from PIL import Image

ID = 'crimson-reaver'
PARTS = {
    'head': dict(box=(672, 46, 828, 194)),
    'torso': dict(box=(845, 222, 1026, 388)),
    'arm_l': dict(box=(768, 414, 844, 552)),
    'arm_r': dict(box=(1458, 414, 1534, 556)),
    'legs': dict(box=(630, 586, 758, 776)),
    'cape': dict(box=(1388, 582, 1528, 790)),
    'axe': dict(box=(20, 829, 182, 1016), clear=[(172, 960, 190, 1020)]),
    'slash': dict(box=(1022, 838, 1194, 924), clear=[(1040, 903, 1200, 930)]),
}


def post(cut):
    legs = cut.pop('legs')
    cut['leg_l'] = legs.crop((0, 0, 62, legs.height))
    cut['leg_r'] = legs.crop((58, 0, legs.width, legs.height))
    cut['axe'] = cut['axe'].rotate(27, resample=Image.BICUBIC, expand=True)
    return cut


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


WEAPON_SCALE = 1.35
GRIP = (0.455, 0.59)


def layout(Layout):
    L = Layout(ID, unit=0.58)
    L.add('cape', 'cape', at=(-34, -178), pivot=(0.5, 0.06), scale=1.45)
    L.add('legBack', 'leg_l', at=(-32, -93), pivot=(0.5, 0.05), rot=0.02)
    L.add('legFront', 'leg_r', at=(29, -93), pivot=(0.5, 0.05), rot=-0.02)
    L.add('torso', 'torso', at=(0, -229), pivot=(0.5, 0.8))
    L.add('armBack', 'arm_l', at=(-84, -241), pivot=(0.5, 0.12), rot=0.2)
    L.add('head', 'head', at=(0, -346), pivot=(0.5, 0.85))
    L.add('armFront', 'arm_r', at=(84, -241), pivot=(0.5, 0.12), rot=-0.5)
    hand = (70, -293 + 0.85 * 137)
    L.add('weapon', 'axe', at=at_pivot(L, 'axe', hand, GRIP, WEAPON_SCALE), pivot=GRIP,
          parent='armFront', rot=0.8, scale=WEAPON_SCALE)
    for part in L.parts:
        if part['name'] == 'torso':
            part.pop('idle', None)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
