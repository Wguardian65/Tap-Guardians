ID = 'guardian'
PARTS = {
    'head': dict(box=(520, 78, 600, 158)),
    'helm': dict(box=(640, 76, 730, 158)),
    'torso': dict(box=(545, 185, 720, 408)),
    'arm_r': dict(box=(770, 80, 858, 236)),
    'arm_l': dict(box=(905, 80, 992, 236)),
    'leg_r': dict(box=(785, 262, 862, 409)),
    'leg_l': dict(box=(915, 262, 996, 409)),
    'cape': dict(box=(10, 466, 245, 682)),
    'shield': dict(box=(262, 470, 408, 682)),
    'sword': dict(box=(436, 440, 545, 683)),
    'glow': dict(box=(555, 466, 775, 683), soft=True, fill=True),
    'orbiters': dict(box=(776, 455, 995, 655), soft=True),
}


def _tint(img, hue, sat, val, hue_mode='set'):
    import numpy as np
    from PIL import Image
    a = img.getchannel('A')
    hsv = np.array(img.convert('RGB').convert('HSV')).astype(np.float32)
    if hue is not None:
        hsv[..., 0] = hue * 255
    hsv[..., 1] = np.clip(hsv[..., 1] * sat, 0, 255)
    hsv[..., 2] = np.clip(hsv[..., 2] * val, 0, 255)
    out = Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB')
    out.putalpha(a)
    return out


def post(cut):
    """Four weapon tiers of the one painted sword: steel, rune blue, violet, and the original gold."""
    sword = cut.pop('sword').rotate(180)
    cut['sword_0'] = _tint(sword, 0.58, 0.16, 0.9)
    cut['sword_1'] = _tint(sword, 0.54, 0.75, 1.0)
    cut['sword_2'] = _tint(sword, 0.76, 0.85, 1.0)
    cut['sword_3'] = sword
    return cut


def at_pivot(L, img, target, pivot, scale=1.0):
    w, h = L.size[img]
    return (target[0] - (pivot[0] - 0.5) * w * scale, target[1] - (pivot[1] - 0.5) * h * scale)


def layout(Layout):
    L = Layout(ID, unit=0.52)
    L.add('halo', 'glow', at=(0, -105), behind=True, add=True, alpha=0.5, scale=1.25, flash=False,
          idle={'alpha': 0.12, 'alphaSpeed': 1.4, 'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 1.4})
    L.add('orbiters', 'orbiters', at=(0, -250), add=True, alpha=0.8, scale=1.8, flash=False,
          idle={'rot': 0.03, 'rotSpeed': 0.8, 'alpha': 0.15, 'alphaSpeed': 1.8})
    L.add('cape', 'cape', at=(-4, -258), pivot=(0.5, 0.06))
    L.add('legBack', 'leg_r', at=(-36, -86), pivot=(0.5, 0.05), scale=1.2, rot=0.03)
    L.add('legFront', 'leg_l', at=(36, -86), pivot=(0.5, 0.05), scale=1.2, rot=-0.03)
    L.add('torso', 'torso', at=(0, -256), pivot=(0.5, 0.8))
    L.add('armBack', 'arm_r', at=(-82, -266), pivot=(0.5, 0.15), rot=0.2)
    L.add('shield', 'shield', at=(-104, -226), pivot=(0.5, 0.2), parent='armBack')
    L.add('head', 'head', at=(0, -388), pivot=(0.5, 0.9))
    L.add('helm', 'helm', at=(0, -432), pivot=(0.5, 0.5), parent='head')
    L.add('armFront', 'arm_l', at=(82, -266), pivot=(0.5, 0.15), rot=-0.45)
    L.add('weapon', 'sword_0', at=at_pivot(L, 'sword_0', (82, -196), (0.5, 0.84), 1.1), pivot=(0.5, 0.84), parent='armFront', rot=1.15, scale=1.1)
    for part in L.parts:
        if part['name'] == 'torso':
            part.pop('idle', None)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
