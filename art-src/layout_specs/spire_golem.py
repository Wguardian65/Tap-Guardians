from layout_core import Layout, layout


def limb(L, name, img, center, joint, parent, scale=1.0, idle=None, behind=False, **kw):
    """A scaled leaf image hung on an unscaled pivot node, so children can attach to the node and keep their offsets."""
    node = L.add(f'{name}_n', None, at=joint, parent=parent, idle=idle, behind=behind)
    L.add(name, img, at=center, parent=node, scale=scale, **kw)
    return node


@layout
def spire_golem():
    L = Layout('spire-golem', unit=1.0)
    L.add('hip', None, at=(0, -185), idle={'y': 2.5, 'moveSpeed': 1.5})
    L.add('chains', 'chains', at=(0, -112), pivot=(0.5, 0.05), parent='hip', scale=0.95, idle={'rot': 0.03, 'rotSpeed': 1.6})
    for side, sx in (('r', -1), ('l', 1)):
        leg = limb(L, f'thigh_{side}', f'thigh_{side}', (sx * 56, -168), (sx * 56, -190), 'hip', scale=1.3,
                   idle={'rot': 0.012, 'rotSpeed': 1.5})
        limb(L, f'shin_{side}', f'shin_{side}', (sx * 58, -70), (sx * 58, -134), leg, scale=1.75, behind=True)
    L.add('torso', None, at=(0, -176), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.6})
    L.add('chest', 'torso', at=(0, -234), parent='torso', scale=1.6)
    for side, sx in (('r', -1), ('l', 1)):
        limb(L, f'arm_{side}', f'arm_{side}', (sx * 112, -200), (sx * 108, -262), 'torso', scale=1.4,
             idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.6 * sx})
    L.add('head', 'head', at=(0, -338), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.6})
    L.add('crystal_r', 'crystal_a', at=(-72, -296), pivot=(0.5, 0.9), parent='torso', scale=1.1, idle={'rot': 0.03, 'rotSpeed': 1.9})
    L.add('crystal_l', 'crystal_c', at=(74, -296), pivot=(0.5, 0.9), parent='torso', scale=1.1, idle={'rot': 0.03, 'rotSpeed': 1.9, 'phase': 1.4})
    L.add('crystal_m', 'crystal_b', at=(50, -310), pivot=(0.5, 0.9), parent='torso', scale=0.8, idle={'rot': 0.04, 'rotSpeed': 2.1, 'phase': 0.7})
    return L, L.finish(height=380, width=299, center=(0, -190), radius=(100, 140))
