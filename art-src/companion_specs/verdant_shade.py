import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ID = 'verdant-shade'
PARTS = {
    'head': dict(box=(386, 54, 532, 220)),
    'hood': dict(box=(1084, 64, 1160, 142)),
    'torso': dict(box=(779, 285, 914, 472), clear=[(774, 285, 782, 440)]),
    'arm_l': dict(box=(1186, 284, 1244, 468)),
    'arm_r': dict(box=(1244, 284, 1297, 468)),
    'legs': dict(box=(519, 526, 636, 720)),
    'cape': dict(box=(4, 776, 168, 1016)),
    'dagger': dict(box=(664, 788, 719, 996)),
        'slash': dict(box=(1221, 782, 1340, 892), soft=True, fill=True),
    'proj': dict(box=(1366, 784, 1414, 826)),
}


def largest(img):
    a = np.array(img)
    lab, n = ndi.label(a[..., 3] > 8, structure=np.ones((3, 3)))
    if n > 1:
        sizes = ndi.sum(a[..., 3] > 8, lab, index=np.arange(1, n + 1))
        a[lab != (int(np.argmax(sizes)) + 1), 3] = 0
    return Image.fromarray(a)


def post(cut):
    for k in ('cape', 'slash', 'proj'):
        cut[k] = largest(cut[k])
    leaf = cut['hood']
    px = np.array(leaf).astype(int)
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    bright = (g > 105) & (g > b + 25) & (g >= r - 10)
    bright = ndi.binary_closing(bright, iterations=2)
    keep = ndi.binary_dilation(bright, iterations=3)
    keep = ndi.binary_opening(keep, iterations=1)
    px[..., 3] = np.where(keep, px[..., 3], 0)
    cut['hood'] = Image.fromarray(px.astype(np.uint8))

    cut['dagger2'] = cut['dagger'].copy()

    legs = cut.pop('legs')
    w, h = legs.size
    mid = w // 2
    cut['leg_r'] = legs.crop((0, 0, mid + 8, h))
    cut['leg_l'] = legs.crop((mid - 8, 0, w, h))

    cut['proj'] = cut['proj'].rotate(-39, expand=True, resample=Image.BICUBIC)
    return cut


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.52)
    L.add('cape', 'cape', at=(0, -222), pivot=(0.5, 0.06), scale=1.15)
    L.add('legBack', 'leg_r', at=(-27, -111), pivot=(0.5, 0.05), scale=1.2)
    L.add('legFront', 'leg_l', at=(27, -111), pivot=(0.5, 0.05), scale=1.2)
    L.add('torso', 'torso', at=(0, -270), pivot=(0.5, 0.8))
    L.add('armBack', 'arm_l', at=(-56, -250), pivot=(0.5, 0.12), rot=0.2)
    L.add('weapon2', 'dagger2', at=at_pivot(L, 'dagger2', (-56, -196), (0.5, 0.2), 0.9), pivot=(0.5, 0.2), parent='armBack', rot=-0.2, scale=0.9)
    L.add('head', 'head', at=(0, -392), pivot=(0.5, 0.9))
    L.add('hood', 'hood', at=(-40, -450), pivot=(0.5, 0.5), parent='head')
    L.add('armFront', 'arm_r', at=(56, -250), pivot=(0.5, 0.12), rot=-0.3)
    L.add('weapon', 'dagger', at=at_pivot(L, 'dagger', (56, -196), (0.5, 0.2), 0.9), pivot=(0.5, 0.2), parent='armFront', rot=0.05, scale=0.9)
    for part in L.parts:
        if part['name'] == 'torso':
            part.pop('idle', None)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
