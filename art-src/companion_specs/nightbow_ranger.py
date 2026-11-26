ID = 'nightbow-ranger'
PARTS = {
    'head': dict(box=(574, 6, 719, 163)),
    'torso': dict(box=(658, 162, 868, 392)),
    'arm_b': dict(box=(956, 386, 1062, 594)),
    'arm_f': dict(box=(1155, 390, 1232, 594)),
    'skirt': dict(box=(158, 592, 318, 824)),
    'cape': dict(box=(634, 592, 812, 824)),
    'boot_b': dict(box=(10, 824, 86, 1000)),
    'boot_f': dict(box=(96, 824, 194, 1000)),
    'bow': dict(box=(1242, 143, 1338, 455)),
    'proj': dict(box=(1476, 198, 1524, 434)),
    'quiver': dict(box=(1322, 454, 1445, 682)),
    'slash': dict(box=(1242, 686, 1386, 758), soft=True, fill=True),
}

PAD = 3
DARK = (22, 24, 36, 255)


def _keep_main(img, frac=0.08):
    import numpy as np
    from scipy import ndimage as ndi
    arr = np.array(img)
    mask = arr[:, :, 3] > 24
    lab, n = ndi.label(ndi.binary_dilation(mask, iterations=2), structure=np.ones((3, 3)))
    if n > 1:
        sizes = ndi.sum(mask, lab, index=np.arange(1, n + 1))
        keep = [i + 1 for i, s in enumerate(sizes) if s >= sizes.max() * frac]
        arr[~np.isin(lab, keep), 3] = 0
    from PIL import Image
    out = Image.fromarray(arr)
    box = out.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    crop = out.crop(box)
    padded = Image.new('RGBA', (crop.width + PAD * 2, crop.height + PAD * 2), (0, 0, 0, 0))
    padded.paste(crop, (PAD, PAD))
    return padded


def _inner(img):
    return img.crop((PAD, PAD, img.width - PAD, img.height - PAD))


def _pad(img):
    out = __import__('PIL.Image', fromlist=['Image']).new('RGBA', (img.width + PAD * 2, img.height + PAD * 2), (0, 0, 0, 0))
    out.paste(img, (PAD, PAD))
    return out


def _leg(skirt, boot, x0, x1, boot_cx, canvas_h, boot_shift=0):
    """One leg: a slice of the tabard over a dark trouser and boot, tabard top at y=0, boot sole at the bottom."""
    from PIL import Image, ImageDraw
    sk = _inner(skirt)
    bt = _inner(boot)
    sw = sk.width
    part = sk.crop((round(x0 * sw), 0, round(x1 * sw), sk.height))
    cx = round(boot_cx * sw) - round(x0 * sw)
    w = max(part.width, cx + bt.width // 2 + 14)
    canvas = Image.new('RGBA', (w, canvas_h), (0, 0, 0, 0))
    by = canvas_h - bt.height
    shaft = bt.width * 0.3
    rect_shift = -bt.width * 0.06 if bt.width > 70 else 0
    d = ImageDraw.Draw(canvas)
    d.rectangle([cx + rect_shift - shaft, canvas_h * 0.3, cx + rect_shift + shaft, by + 20], fill=DARK)
    canvas.alpha_composite(bt, (cx - bt.width // 2 + boot_shift, by))
    canvas.alpha_composite(part, (0, 0))
    return _pad(canvas)


def post(cut):
    from PIL import Image
    for name in ('arm_b', 'arm_f', 'quiver', 'slash'):
        cut[name] = _keep_main(cut[name])
    cut['bow'] = _keep_main(cut['bow'], 1.0)
    skirt = cut.pop('skirt')
    boot_b = cut.pop('boot_b')
    boot_f = cut.pop('boot_f')
    sk_h = skirt.height - PAD * 2
    canvas_h = sk_h + 108
    cut['leg_b'] = _leg(skirt, boot_b, 0.0, 0.58, 0.27, canvas_h)
    cut['leg_f'] = _leg(skirt, boot_f, 0.42, 1.0, 0.76, canvas_h, boot_shift=0)
    cut['proj'] = cut['proj'].rotate(90, expand=True)
    return cut


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.4)
    sw = 147
    lb_w, lb_h = L.size['leg_b']
    lf_w, lf_h = L.size['leg_f']
    top = -(lb_h)
    cw, ch = L.size['cape']
    L.add('cape', 'cape', at=(-25, -470 + 0.42 * ch * 1.5), pivot=(0.5, 0.08), scale=1.5)
    L.add('legBack', 'leg_b', at=(-sw / 2 + lb_w / 2, top / 2 - 0), pivot=(0.27 * sw / lb_w, 0.06), rot=0.02)
    L.add('legFront', 'leg_f', at=(-sw / 2 + 0.42 * sw + lf_w / 2, top / 2), pivot=((0.58 - 0.42) * sw / lf_w + 0.0, 0.06), rot=-0.02)
    L.add('quiver', 'quiver', at=(-92, -470), pivot=(0.5, 0.5), rot=-0.4)
    L.add('torso', 'torso', at=(0, -408), pivot=(0.5, 0.8))
    L.add('armBack', 'arm_b', at=(-74, -372), pivot=(0.5, 0.1), rot=0.2)
    L.add('head', 'head', at=(0, -545), pivot=(0.5, 0.9))
    L.add('armFront', 'arm_f', at=(72, -372), pivot=(0.5, 0.1), rot=-0.3)
    hand = (64, -372 - 0.4 * 192 + 0.8 * 192)
    L.add('weapon', 'bow', at=at_pivot(L, 'bow', hand, (0.42, 0.49)), pivot=(0.42, 0.49), parent='armFront', rot=0.3)
    for part in L.parts:
        if part['name'] == 'torso':
            part.pop('idle', None)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
