from layout_core import Layout, layout


def _hang(L, img, pivot_pt, scale, pivot_y=0.05):
    """Centre of `img` hanging from pivot_pt with its pivot near the top edge."""
    h = L.size[img][1]
    return (pivot_pt[0], pivot_pt[1] + (0.5 - pivot_y) * h * scale)


@layout
def void_god():
    L = Layout('void-god', unit=1.4, hover=40)
    L.add('hip', None, at=(0, -200), idle={'y': 4, 'moveSpeed': 1.2})
    L.add('star', 'star', at=(0, -205), parent='hip', scale=2.6, alpha=0.4, add=True, flash=False,
          idle={'spin': 0.25, 'alpha': 0.15, 'alphaSpeed': 1.6, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.6})
    L.add('void_aura', 'eye_big', at=(0, -200), parent='hip', scale=3.4, alpha=0.38, add=True, flash=False,
          idle={'spin': -0.3, 'alpha': 0.12, 'alphaSpeed': 1.3})
    L.add('wisp_l', 'wisp_a', at=(-108, -150), parent='hip', scale=1.1, alpha=0.9, flash=False,
          idle={'rot': 0.06, 'rotSpeed': 1.4, 'alpha': 0.12, 'alphaSpeed': 1.9})
    L.add('wisp_r', 'wisp_a', at=(108, -150), parent='hip', scale=1.1, alpha=0.9, flip=True, flash=False,
          idle={'rot': 0.06, 'rotSpeed': 1.4, 'phase': 1.5, 'alpha': 0.12, 'alphaSpeed': 1.9})
    L.add('mist', 'wisp_c', at=(0, -70), parent='hip', scale=1.4, alpha=0.4, flash=False,
          idle={'sx': 0.05, 'scaleSpeed': 1.1, 'alpha': 0.12, 'alphaSpeed': 1.5})
    L.add('ring_back', 'ring_back', at=(0, -214), parent='hip', scale=1.7, rot=-0.05, alpha=0.9, flash=False,
          idle={'sy': 0.08, 'scaleSpeed': 1.2, 'rot': 0.02, 'rotSpeed': 1.0})

    tentacles = (
        ('tentacle_5', -92, 0.3, 1.25, False, 0.0), ('tentacle_5', 92, -0.3, 1.25, True, 1.4),
        ('tentacle_1', -58, 0.1, 1.25, False, 0.8), ('tentacle_1', 58, -0.1, 1.25, True, 2.2),
        ('tentacle_3', -30, 0.04, 1.3, False, 1.6), ('tentacle_4', 30, -0.04, 1.3, True, 0.4),
        ('tentacle_2', -72, 0.2, 1.1, False, 2.6), ('tentacle_2', 72, -0.2, 1.1, True, 3.3),
    )
    for i, (img, x, rot, sc, flip, ph) in enumerate(tentacles):
        L.add(f'tentacle_{i + 1}', img, at=_hang(L, img, (x, -160), sc), pivot=(0.5, 0.05), parent='hip', rot=rot, scale=sc, flip=flip,
              idle={'rot': 0.08, 'rotSpeed': 1.25, 'phase': ph})
    L.add('spike_long', 'spike_long', at=_hang(L, 'spike_long', (0, -152), 1.9), pivot=(0.5, 0.05), parent='hip', scale=1.9,
          idle={'rot': 0.025, 'rotSpeed': 1.3, 'sy': 0.03, 'scaleSpeed': 1.5})

    for i, img in enumerate(('ring_seg_1', 'ring_seg_2', 'ring_seg_3', 'ring_seg_4')):
        L.add(f'arc_{i}', img, at=(0, -205), parent='hip', scale=1.3, add=True, alpha=0.85, flash=False,
              idle={'orbitRx': 108 + 6 * i, 'orbitRy': 26, 'orbitSpeed': 0.7 + 0.2 * i, 'phase': 1.6 * i, 'alpha': 0.2, 'alphaSpeed': 2})
    for i, (img, rx, ry, spd) in enumerate((('eye_a', 96, 34, 1.0), ('eye_b', 104, 30, 0.8), ('crystal_a', 140, 40, 0.6),
                                            ('crystal_b', 130, 36, 0.75), ('crystal_c', 148, 44, 0.55), ('crystal_d', 124, 32, 0.9))):
        L.add(f'orbit_{i}', img, at=(0, -205), parent='hip', flash=False,
              idle={'orbitRx': rx, 'orbitRy': ry, 'orbitSpeed': spd, 'phase': 1.05 * i, 'rot': 0.1, 'rotSpeed': 2})
    L.add('body', 'body', at=(0, -205), parent='hip', scale=1.25, idle={'sx': 0.01, 'sy': 0.012, 'scaleSpeed': 1.5})
    L.add('ring_front', 'ring_front', at=(0, -186), parent='hip', scale=1.75, rot=0.05, flash=False,
          idle={'sy': 0.08, 'scaleSpeed': 1.2, 'rot': 0.02, 'rotSpeed': 1.1, 'phase': 1})
    L.add('crown', 'crown', at=(0, -288), pivot=(0.5, 0.85), parent='hip', scale=1.0,
          idle={'y': 1.5, 'moveSpeed': 1.4, 'rot': 0.012, 'rotSpeed': 1.0})
    return L, L.finish(height=449, width=386, center=(0, -160), radius=(83, 115))
