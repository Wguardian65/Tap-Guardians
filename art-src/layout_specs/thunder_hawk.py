from layout_core import Layout, layout


def limb(L, name, img, center, joint, parent, scale=1.0, idle=None, behind=False, **kw):
    """A scaled leaf image hung on an unscaled pivot node, so children can attach to the node and keep their offsets."""
    node = L.add(f'{name}_n', None, at=joint, parent=parent, idle=idle, behind=behind)
    L.add(name, img, at=center, parent=node, scale=scale, **kw)
    return node


@layout
def thunder_hawk():
    L = Layout('thunder-hawk', unit=1.15, hover=44)
    L.add('hip', None, at=(0, -160), idle={'y': 4, 'moveSpeed': 1.9})
    limb(L, 'wing_l', 'wing_l', (-98, -205), (-36, -265), 'hip', scale=1.5, behind=True, idle={'rot': 0.09, 'rotSpeed': 2.0})
    limb(L, 'wing_r', 'wing_r', (98, -205), (36, -265), 'hip', scale=1.5, behind=True, idle={'rot': 0.09, 'rotSpeed': 2.0, 'phase': 0.3})
    limb(L, 'tail', 'tail', (0, -80), (0, -142), 'hip', scale=2.0, behind=True, idle={'rot': 0.05, 'rotSpeed': 1.5, 'phase': 0.8, 'sy': 0.02, 'scaleSpeed': 1.7})
    L.add('torso', None, at=(0, -160), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.014, 'sx': 0.008, 'scaleSpeed': 2.0})
    L.add('body', 'body', at=(0, -165), parent='torso', scale=1.5)
    limb(L, 'talon_r', 'talon_r', (-26, -108), (-26, -140), 'torso', scale=1.4, idle={'rot': 0.05, 'rotSpeed': 1.8})
    limb(L, 'talon_l', 'talon_l', (34, -104), (34, -138), 'torso', scale=1.4, idle={'rot': 0.05, 'rotSpeed': 1.8, 'phase': 1.5})
    L.add('horn_l', 'horn_l', at=(-18, -296), pivot=(0.5, 0.9), parent='torso', scale=1.3, behind=True, idle={'rot': 0.03, 'rotSpeed': 1.5})
    L.add('horn_r', 'horn_r', at=(16, -300), pivot=(0.5, 0.9), parent='torso', scale=1.3, behind=True, idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': 1})
    L.add('head', 'head', at=(14, -250), pivot=(0.35, 0.85), parent='torso', scale=1.3, idle={'rot': 0.04, 'rotSpeed': 1.6, 'y': 2, 'moveSpeed': 1.9})
    return L, L.finish(height=394, width=399, center=(0, -197), radius=(140, 150))
