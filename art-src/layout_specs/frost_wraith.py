from layout_core import Layout, layout


def hung(L, name, img, tip, pivot, scale, **kw):
    """Adds a strip so that its pivot lands on `tip` (design pixels)."""
    w, h = L.size[img]
    px, py = pivot
    at = (tip[0] - (px - 0.5) * w * scale, tip[1] - (py - 0.5) * h * scale)
    return L.add(name, img, at=at, pivot=pivot, scale=scale, **kw)


@layout
def frost_wraith():
    L = Layout('frost-wraith', unit=1.25, hover=36)
    L.add('hip', None, at=(0, -120), idle={'y': 4, 'moveSpeed': 1.3})
    for i, (img, x, rot, ph) in enumerate((('icicle_1', -58, 0.1, 0.0), ('icicle_3', -26, 0.04, 1.1), ('icicle_2', 8, -0.03, 2.0), ('icicle_4', 40, -0.08, 2.9), ('icicle_5', 70, -0.16, 3.7))):
        hung(L, f'drip_{i}', img, (x, -64), (0.5, 0.05), 1.15, parent='hip', behind=True, rot=rot, alpha=0.9, idle={'rot': 0.07, 'rotSpeed': 1.6, 'phase': ph, 'alpha': 0.1, 'alphaSpeed': 2.1})
    hung(L, 'robe_side_l', 'robe_side_l', (-62, -200), (0.85, 0.03), 1.45, parent='hip', idle={'rot': 0.04, 'rotSpeed': 1.2})
    hung(L, 'robe_side_r', 'robe_side_r', (62, -200), (0.15, 0.03), 1.45, parent='hip', idle={'rot': 0.04, 'rotSpeed': 1.2, 'phase': 1.6})
    hung(L, 'robe_flare_l', 'robe_flare_l', (-26, -196), (0.8, 0.03), 1.5, parent='hip', idle={'rot': 0.045, 'rotSpeed': 1.4, 'phase': 0.7})
    hung(L, 'robe_flare_r', 'robe_flare_r', (26, -196), (0.2, 0.03), 1.5, parent='hip', idle={'rot': 0.045, 'rotSpeed': 1.4, 'phase': 2.2})
    hung(L, 'robe_center', 'robe_center', (0, -200), (0.5, 0.03), 1.55, parent='hip', idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': 1.0, 'sy': 0.015, 'scaleSpeed': 1.6})
    L.add('arm_l', 'arm_l', at=(-72, -168), pivot=(0.6, 0.1), parent='hip', rot=0.3, idle={'rot': 0.06, 'rotSpeed': 1.4})
    L.add('arm_r', 'arm_r', at=(72, -168), pivot=(0.4, 0.1), parent='hip', rot=-0.3, idle={'rot': 0.06, 'rotSpeed': 1.4, 'phase': 1.3})
    L.add('torso', 'torso', at=(0, -192), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.008, 'scaleSpeed': 1.7})
    L.add('hood', 'hood', at=(0, -272), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.025, 'rotSpeed': 1.2, 'y': 2, 'moveSpeed': 1.5})
    return L, L.finish(height=408, width=335, center=(0, -170), radius=(100, 140))
