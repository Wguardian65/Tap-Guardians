ID = 'frostward'
PARTS = {
    'head': dict(box=(484, 44, 610, 158)),
    'eyes': dict(box=(1146, 84, 1204, 122), soft=True, tol=40, erode=0, min_area=10),
    'torso': dict(box=(868, 196, 1070, 362)),
    'arm_l': dict(box=(594, 394, 660, 526)),
    'arm_r': dict(box=(1144, 394, 1210, 526)),
    'legs': dict(box=(192, 572, 322, 730)),
    'cape': dict(box=(830, 556, 1015, 730)),
    'spear': dict(box=(34, 736, 116, 1016)),
    'star': dict(box=(850, 780, 980, 895)),
    'swirl': dict(box=(1398, 798, 1520, 892), soft=True, fill=True, tol=30, clear=[(1380, 780, 1416, 812)]),
}


def _split(img, overlap=4):
    inner = img.crop((3, 3, img.width - 3, img.height - 3))
    mid = inner.width // 2
    halves = []
    from PIL import Image
    for box in ((0, 0, mid + overlap, inner.height), (mid - overlap, 0, inner.width, inner.height)):
        part = inner.crop(box)
        out = Image.new('RGBA', (part.width + 6, part.height + 6), (0, 0, 0, 0))
        out.paste(part, (3, 3))
        halves.append(out)
    return halves


def post(cut):
    cut['leg_back'], cut['leg_front'] = _split(cut.pop('legs'))
    cut['proj'] = cut.pop('star')
    cut['slash'] = cut.pop('swirl')
    return cut


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.59)
    L.add('cape', 'cape', at=at_pivot(L, 'cape', (-4, -284), (0.85, 0.06), 1.2), pivot=(0.85, 0.06), scale=1.2)
    L.add('legBack', 'leg_back', at=(-31, -76), pivot=(0.5, 0.05), rot=0.03)
    L.add('legFront', 'leg_front', at=(31, -76), pivot=(0.5, 0.05), rot=-0.03)
    L.add('torso', 'torso', at=(0, -216), pivot=(0.5, 0.8))
    L.add('armBack', 'arm_l', at=at_pivot(L, 'arm_l', (-82, -280), (0.5, 0.12)), pivot=(0.5, 0.12), rot=0.2)
    L.add('head', 'head', at=(0, -336), pivot=(0.5, 0.9))
    L.add('eyes', 'eyes', at=(16.5, -325.7), pivot=(0.5, 0.5), parent='head', add=True, flash=False)
    L.add('armFront', 'arm_r', at=at_pivot(L, 'arm_r', (82, -280), (0.5, 0.12)), pivot=(0.5, 0.12), rot=-0.3)
    grip = (0.5, 0.6)
    L.add('weapon', 'spear', at=at_pivot(L, 'spear', (82, -168), grip, 1.5), pivot=grip, parent='armFront', rot=0.3, scale=1.5)
    for part in L.parts:
        if part['name'] == 'torso':
            part.pop('idle', None)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
