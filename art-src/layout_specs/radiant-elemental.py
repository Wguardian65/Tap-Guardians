from layout_core import Layout, layout


@layout
def radiant_elemental():
    L = Layout('radiant-elemental', unit=3.0, hover=36)
    L.add('hip', None, at=(0, -75), idle={'y': 1.6, 'moveSpeed': 1.4})
    L.add('burst', 'light_fx', at=(0, -82), parent='hip', behind=True, alpha=0.7, add=True, flash=False, scale=2.0, idle={'alpha': 0.3, 'alphaSpeed': 2.0, 'sx': 0.06, 'sy': 0.06, 'scaleSpeed': 2.0})
    L.add('ring_back', 'ring_middle', at=(0, -80), parent='hip', rot=-0.12, scale=1.9, flash=False, idle={'rot': 0.03, 'rotSpeed': 1.0, 'sy': 0.1, 'scaleSpeed': 1.3})
    L.add('crystal_under', 'crystal_large', at=(0, -34), pivot=(0.5, 0.1), parent='hip', scale=1.7, idle={'rot': 0.03, 'rotSpeed': 1.6, 'y': 1.5, 'moveSpeed': 1.8})
    L.add('ring_mid', 'ring_upper', at=(0, -88), parent='hip', rot=0.12, scale=1.9, flash=False, idle={'rot': 0.04, 'rotSpeed': 1.2, 'sy': 0.1, 'scaleSpeed': 1.7, 'phase': 1})
    L.add('core', 'core', at=(0, -82), parent='hip', scale=1.9, idle={'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 2.4})
    L.add('ring_low', 'ring_lower', at=(0, -60), parent='hip', rot=-0.1, scale=1.8, flash=False, idle={'rot': 0.05, 'rotSpeed': 1.5, 'sy': 0.12, 'scaleSpeed': 2.1, 'phase': 2})
    for i, (img, rx, ry, spd, ph, sc) in enumerate((('crystal_small_1', 62, 16, 0.8, 0.0, 1.5), ('crystal_small_2', 68, 18, 1.1, 1.6, 1.4), ('crystal_small_1', 58, 14, 0.9, 3.4, 1.3), ('crystal_small_2', 64, 16, 1.3, 5.0, 1.3), ('crystal_large', 72, 18, 0.7, 2.5, 0.9))):
        L.add(f'orbit_{i}', img, at=(0, -82), parent='hip', flash=False, scale=sc, idle={'orbitRx': rx, 'orbitRy': ry, 'orbitSpeed': spd, 'phase': ph, 'rot': 0.1, 'rotSpeed': 2})
    return L, L.finish(height=354, width=369, center=(0, -59), radius=(110, 100))
