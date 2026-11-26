from PIL import Image

ID = 'voidcaller'
PARTS = {
    'head': dict(box=(505, 40, 678, 242)),
    'torso': dict(box=(857, 292, 1058, 528)),
    'arm_r': dict(box=(862, 578, 947, 742)),
    'arm_l': dict(box=(947, 578, 1031, 742)),
    'leg_r': dict(box=(666, 792, 744, 1012)),
    'leg_l': dict(box=(744, 792, 822, 1012)),
    'cape': dict(box=(2, 660, 191, 1010), clear=[(0, 655, 200, 668), (186, 660, 200, 1010)]),
    'staff': dict(box=(1250, 52, 1432, 546), holes=70, clear=[(1385, 215, 1440, 560), (1426, 100, 1445, 145), (1404, 144, 1424, 160), (1376, 246, 1392, 266), (1308, 54, 1331, 76)]),
    'proj': dict(box=(1438, 170, 1510, 243)),
    'slash': dict(box=(1250, 840, 1422, 1002), soft=True, fill=True, clear=[(1362, 878, 1450, 972), (1385, 972, 1450, 1004)]),
}

EYES = ((583, 181), (619, 181))
HEAD_BOX = (505, 40)


def _eyes(head):
    from PIL import Image, ImageDraw, ImageFilter
    ox, oy = HEAD_BOX
    # head cut is trimmed to its bounds; recover the offset from the sheet bounds of the helm (511, 44)
    off_x, off_y = 511 - 3, 44 - 3
    glow = Image.new('RGBA', head.size, (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    for ex, ey in EYES:
        cx, cy = ex - off_x, ey - off_y
        g.ellipse([cx - 11, cy - 7, cx + 11, cy + 7], fill=(190, 70, 255, 150))
    glow = glow.filter(ImageFilter.GaussianBlur(3.5))
    core = Image.new('RGBA', head.size, (0, 0, 0, 0))
    c = ImageDraw.Draw(core)
    for k, (ex, ey) in enumerate(EYES):
        cx, cy = ex - off_x, ey - off_y
        s = -1 if k == 0 else 1
        c.polygon([(cx - 8 * s, cy - 4), (cx + 8 * s, cy + 2), (cx - 8 * s, cy + 5), (cx - 10 * s, cy)], fill=(236, 150, 255, 255))
        c.polygon([(cx - 5 * s, cy - 1), (cx + 5 * s, cy + 1), (cx - 5 * s, cy + 3)], fill=(255, 240, 255, 255))
    out = head.copy()
    mask = head.getchannel('A')
    # glow only inside the opaque head
    glow.putalpha(Image.eval(glow.getchannel('A'), lambda v: v).point(lambda v: v))
    base = Image.new('RGBA', head.size, (0, 0, 0, 0))
    base.alpha_composite(glow)
    base.alpha_composite(core)
    base.putalpha(Image.composite(base.getchannel('A'), Image.new('L', head.size, 0), mask))
    out.alpha_composite(base)
    return out


def _largest(img, keep=0.03):
    import numpy as np
    from scipy import ndimage as ndi
    arr = np.array(img)
    solid = arr[:, :, 3] > 16
    lab, n = ndi.label(ndi.binary_dilation(solid, iterations=3), structure=np.ones((3, 3)))
    if n < 2:
        return img
    sizes = ndi.sum(solid, lab, index=np.arange(1, n + 1))
    ok = [i + 1 for i, v in enumerate(sizes) if v >= sizes.max() * keep]
    arr[~np.isin(lab, ok), 3] = 0
    return Image.fromarray(arr)


def _unwhite(img):
    import numpy as np
    arr = np.array(img)
    box = arr[52:70, 117:134]
    pale = box[:, :, :3].min(axis=2) > 150
    box[pale, 3] = 0
    return Image.fromarray(arr)


def post(cut):
    for name in ('head', 'torso', 'arm_r', 'arm_l', 'leg_r', 'leg_l', 'cape', 'staff'):
        cut[name] = _largest(cut[name])
    cut['staff'] = _unwhite(cut['staff'])
    cut['head'] = _eyes(cut['head'])
    cape = cut['cape']
    cut['cape'] = cape.resize((round(cape.width * 1.45), cape.height), Image.LANCZOS)
    return cut


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.45)
    L.add('cape', 'cape', at=(-4, -204), pivot=(0.5, 0.06), scale=1.1)
    L.add('legBack', 'leg_r', at=(-39, -107), pivot=(0.5, 0.05), rot=0.02)
    L.add('legFront', 'leg_l', at=(39, -107), pivot=(0.5, 0.05), rot=-0.02)
    L.add('torso', 'torso', at=(0, -262), pivot=(0.5, 0.8))
    L.add('armBack', 'arm_r', at=at_pivot(L, 'arm_r', (-84, -340), (0.5, 0.12)), pivot=(0.5, 0.12), rot=0.2)
    L.add('head', 'head', at=(0, -430), pivot=(0.5, 0.9))
    L.add('armFront', 'arm_l', at=at_pivot(L, 'arm_l', (84, -340), (0.5, 0.12)), pivot=(0.5, 0.12), rot=-0.3)
    GRIP = (0.33, 0.86)
    SH = (0.446, 0.67)
    hand = at_pivot(L, 'arm_l', (84, -340), (0.5, 0.12))
    w, h = L.size['arm_l']
    hand = (hand[0] + (GRIP[0] - 0.5) * w, hand[1] + (GRIP[1] - 0.5) * h)
    L.add('weapon', 'staff', at=at_pivot(L, 'staff', hand, SH), pivot=SH, parent='armFront', rot=0.3)
    for part in L.parts:
        if part['name'] == 'torso':
            part.pop('idle', None)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
