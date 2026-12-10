from layout_core import Layout, layout


def _hang(L, img, pivot_pt, scale, pivot_y=0.06):
    """Centre of `img` hanging from pivot_pt with its pivot near the top edge."""
    h = L.size[img][1]
    return (pivot_pt[0], pivot_pt[1] + (0.5 - pivot_y) * h * scale)


@layout
def astral_horror():
    L = Layout('astral-horror', unit=1.5, hover=34)
    L.add('hip', None, at=(0, -190), idle={'y': 4, 'moveSpeed': 1.3})
    L.add('vortex', 'vortex', at=(0, -205), parent='hip', scale=1.6, alpha=0.55, add=True, flash=False,
          idle={'spin': 0.35, 'alpha': 0.15, 'alphaSpeed': 1.4})
    L.add('mist', 'wisp', at=(0, -105), parent='hip', scale=1.9, alpha=0.4, flash=False,
          idle={'sx': 0.05, 'scaleSpeed': 1.2, 'alpha': 0.15, 'alphaSpeed': 1.7})
    L.add('shell', 'shell', at=(0, -206), parent='hip', scale=1.35, idle={'sx': 0.015, 'sy': 0.02, 'scaleSpeed': 1.4})
    orbiters = (
        ('eye_d', 118, 30, 0.8, 0.0), ('eye_e', 110, 28, 1.0, 2.1), ('eye_f', 128, 34, 0.7, 4.2),
        ('eye_a', 122, 26, 1.2, 1.0), ('eye_b', 106, 24, 1.4, 3.1), ('eye_c', 130, 30, 0.9, 5.3),
    )
    for i, (img, rx, ry, spd, ph) in enumerate(orbiters):
        L.add(f'orbit_{i}', img, at=(0, -212), parent='hip', flash=False,
              idle={'orbitRx': rx, 'orbitRy': ry, 'orbitSpeed': spd, 'phase': ph, 'rot': 0.1, 'rotSpeed': 2})
    tentacles = (
        ('tentacle_6', -36, 0.0, 1.3, False, 0.0), ('tentacle_5', 36, 0.0, 1.3, True, 1.3),
        ('tentacle_1', -104, 0.32, 1.2, False, 0.7), ('tentacle_2', 104, -0.32, 1.2, True, 2.0),
        ('tentacle_3', -70, 0.14, 1.3, False, 1.9), ('tentacle_4', 70, -0.14, 1.3, True, 0.4),
    )
    for name, x, rot, sc, flip, ph in tentacles:
        L.add(name, name, at=_hang(L, name, (x, -156), sc), pivot=(0.5, 0.06), parent='hip', rot=rot, scale=sc, flip=flip,
              idle={'rot': 0.09, 'rotSpeed': 1.3, 'phase': ph})
    L.add('body', 'body', at=(0, -178), parent='hip', idle={'sy': 0.015, 'sx': 0.008, 'scaleSpeed': 1.6})
    L.add('core', 'core', at=(0, -212), parent='hip', idle={'sx': 0.014, 'sy': 0.014, 'scaleSpeed': 1.9, 'rot': 0.012, 'rotSpeed': 0.9})
    return L, L.finish(height=402, width=458, center=(0, -134), radius=(92, 96))
