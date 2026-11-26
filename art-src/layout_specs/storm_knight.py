from layout_core import Layout, layout


def limb(L, name, img, center, joint, parent, scale=1.0, idle=None, behind=False, **kw):
    """A scaled leaf image hung on an unscaled pivot node, so children can attach to the node and keep their offsets."""
    node = L.add(f'{name}_n', None, at=joint, parent=parent, idle=idle, behind=behind)
    L.add(name, img, at=center, parent=node, scale=scale, **kw)
    return node


@layout
def storm_knight():
    L = Layout('storm-knight', unit=1.15)
    L.add('hip', None, at=(0, -150), idle={'y': 2.5, 'moveSpeed': 1.5})
    limb(L, 'wing_r', 'wing_r', (-84, -262), (-34, -290), 'hip', scale=2.0, behind=True, idle={'rot': 0.05, 'rotSpeed': 1.3})
    limb(L, 'wing_l', 'wing_l', (84, -262), (34, -290), 'hip', scale=2.0, behind=True, idle={'rot': 0.05, 'rotSpeed': 1.3, 'phase': 0.5})
    limb(L, 'cape', 'cape', (-4, -150), (0, -240), 'hip', scale=2.0, behind=True, idle={'rot': 0.02, 'rotSpeed': 1.2, 'sy': 0.012, 'scaleSpeed': 1.4})
    for side, sx in (('r', -1), ('l', 1)):
        leg = limb(L, f'thigh_{side}', f'thigh_{side}', (sx * 34, -112), (sx * 34, -146), 'hip', scale=1.8,
                   idle={'rot': 0.012, 'rotSpeed': 1.5})
        limb(L, f'shin_{side}', f'shin_{side}', (sx * 35, -43), (sx * 35, -84), leg, scale=1.8, behind=True)
    L.add('torso', None, at=(0, -150), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.6})
    L.add('chest', 'torso', at=(0, -206), parent='torso', scale=1.4)
    L.add('head', 'head', at=(0, -290), pivot=(0.5, 0.85), parent='torso', scale=1.15, idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.6})
    axe_arm = limb(L, 'arm_r', 'arm_r', (-76, -206), (-72, -250), 'torso', scale=1.55, idle={'rot': 0.04, 'rotSpeed': 1.4})
    L.add('axe', 'axe', at=(-112, -128), pivot=(0.5, 0.5), parent=axe_arm, scale=1.3)
    limb(L, 'arm_l', 'arm_l', (74, -206), (70, -250), 'torso', scale=1.55, idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 1.0})
    L.add('shield', 'shield', at=(66, -176), pivot=(0.5, 0.2), parent='torso', scale=1.3, idle={'rot': 0.02, 'rotSpeed': 1.5, 'phase': 0.6})
    return L, L.finish(height=400, width=355, center=(0, -200), radius=(110, 150))
