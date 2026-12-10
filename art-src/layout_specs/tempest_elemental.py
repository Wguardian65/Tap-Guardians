from layout_core import Layout, layout


@layout
def tempest_elemental():
    L = Layout('tempest-elemental', unit=1.1, hover=36)
    L.add('hip', None, at=(0, -190), idle={'y': 3.5, 'moveSpeed': 1.4})
    L.add('tail_n', None, at=(0, -165), parent='hip', idle={'rot': 0.05, 'rotSpeed': 1.2})
    L.add('vortex_tail', 'vortex_tail', at=(0, -82), parent='tail_n', scale=1.35, idle={'sx': 0.04, 'scaleSpeed': 1.8})
    L.add('vortex_back', 'vortex_upper', at=(0, -170), parent='hip', scale=2.0, alpha=0.85, flash=False, idle={'rot': 0.05, 'rotSpeed': 1.0, 'alpha': 0.15, 'alphaSpeed': 1.8, 'sx': 0.04, 'scaleSpeed': 1.5})
    L.add('ring_top', 'ring_a', at=(0, -262), parent='hip', scale=1.8, flash=False, idle={'rot': 0.03, 'rotSpeed': 1.0, 'sy': 0.1, 'scaleSpeed': 1.3, 'y': 3, 'moveSpeed': 1.1})
    L.add('shell', 'shell', at=(0, -196), pivot=(0.5, 0.5), parent='hip', scale=2.0, idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.7})
    L.add('core', 'core', at=(0, -218), parent='hip', scale=1.25, alpha=0.9, flash=False, idle={'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 2.4, 'alpha': 0.1, 'alphaSpeed': 2.4})
    L.add('ring_mid', 'ring_b', at=(0, -186), parent='hip', scale=2.1, rot=-0.06, flash=False, idle={'rot': 0.03, 'rotSpeed': 1.2, 'sy': 0.1, 'scaleSpeed': 1.6, 'phase': 1})
    L.add('crystal_top', 'crystal_large', at=(0, -330), pivot=(0.5, 0.8), parent='hip', scale=1.1, idle={'y': 4, 'moveSpeed': 1.6, 'rot': 0.03, 'rotSpeed': 1.4})
    for name, img, x, y, sc, rx, ry, spd, ph in (
        ('crystal_l1', 'orbit_1', -150, -235, 1.3, 8, 16, 1.0, 0.0),
        ('crystal_r1', 'orbit_2', 148, -240, 1.3, 8, 16, 1.2, 1.7),
        ('crystal_l2', 'orbit_3', -128, -125, 1.3, 8, 18, 0.9, 3.0),
        ('crystal_r2', 'orbit_4', 126, -122, 1.3, 8, 18, 1.1, 4.4),
        ('crystal_l3', 'orbit_5', -66, -66, 1.3, 6, 14, 1.3, 5.6),
        ('crystal_r3', 'crystal_medium', 70, -70, 1.1, 6, 14, 1.0, 2.2),
        ('crystal_r4', 'crystal_side', 108, -168, 1.0, 6, 14, 1.4, 0.8),
        ('crystal_l4', 'crystal_small', -96, -165, 1.2, 6, 14, 1.2, 3.8),
    ):
        L.add(name, img, at=(x, y), parent='hip', scale=sc, flash=False, idle={'orbitRx': rx, 'orbitRy': ry, 'orbitSpeed': spd, 'phase': ph, 'rot': 0.1, 'rotSpeed': 2})
    return L, L.finish(height=409, width=361, center=(0, -186), radius=(120, 150))
