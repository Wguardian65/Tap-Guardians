from layout_core import Layout, layout


def limb(L, name, img, center, joint, parent, scale=1.0, idle=None, behind=False, **kw):
    """A scaled leaf image hung on an unscaled pivot node, so children can attach to the node and keep their offsets."""
    node = L.add(f'{name}_n', None, at=joint, parent=parent, idle=idle, behind=behind)
    L.add(name, img, at=center, parent=node, scale=scale, **kw)
    return node


@layout
def storm_wraith():
    L = Layout('storm-wraith', unit=0.9, hover=34)
    L.add('hip', None, at=(0, -170), idle={'y': 4, 'moveSpeed': 1.4})
    limb(L, 'lower_body', 'lower_body', (0, -108), (0, -200), 'hip', scale=1.5, idle={'rot': 0.02, 'rotSpeed': 1.2, 'sy': 0.015, 'scaleSpeed': 1.5})
    L.add('torso', None, at=(0, -170), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.008, 'scaleSpeed': 1.7})
    L.add('chest', 'torso', at=(0, -226), parent='torso', scale=1.25)
    limb(L, 'arm_r', 'arm_r', (-84, -222), (-52, -268), 'torso', scale=1.3, idle={'rot': 0.06, 'rotSpeed': 1.4})
    limb(L, 'arm_l', 'arm_l', (84, -222), (52, -268), 'torso', scale=1.3, idle={'rot': 0.06, 'rotSpeed': 1.4, 'phase': 1.2})
    L.add('chains', 'chains', at=(0, -150), pivot=(0.5, 0.1), parent='torso', scale=1.25, idle={'rot': 0.04, 'rotSpeed': 1.9})
    L.add('head', 'head', at=(0, -318), pivot=(0.5, 0.85), parent='torso', scale=1.2, idle={'rot': 0.025, 'rotSpeed': 1.2, 'y': 2, 'moveSpeed': 1.5})
    L.add('head_glow', 'head_glow', at=(0, -318), parent='head', scale=1.2, alpha=0.0, flash=False, idle={'alpha': 0.55, 'alphaSpeed': 1.1})
    L.add('halo', 'ring_halo', at=(0, -392), parent='torso', scale=1.35, flash=False, idle={'sy': 0.08, 'scaleSpeed': 1.3, 'rot': 0.03, 'rotSpeed': 0.9, 'y': 2, 'moveSpeed': 1.6})
    for img, x, y, ph in (('ring_orbit_a', -108, -330, 0.0), ('ring_orbit_b', 108, -300, 3.1)):
        L.add(f'orbit_{img[-1]}', img, at=(x, y), parent='torso', flash=False, scale=1.1, idle={'orbitRx': 8, 'orbitRy': 14, 'orbitSpeed': 1.2, 'phase': ph, 'rot': 0.08, 'rotSpeed': 1.6})
    return L, L.finish(height=378, width=264, center=(0, -190), radius=(100, 150))
