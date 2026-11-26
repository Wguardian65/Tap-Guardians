from layout_core import Layout, layout


@layout
def fallen_archon():
    L = Layout('fallen-archon', unit=3.6)
    L.add('hip', None, at=(0, -36), idle={'y': 0.8, 'moveSpeed': 1.4})
    for side, sx, w, h in (('l', -1, 64, 42), ('r', 1, 65, 42)):
        px = 0.92 if sx < 0 else 0.08
        for tag, scale, root, rot, alpha, phase in (('back', 1.45, (18, -66), 0.5, 0.5, 0.8), ('', 1.25, (20, -62), 0.28, None, 1.5)):
            cx = sx * root[0] - (px - 0.5) * w * scale
            cy = root[1] - 0.35 * h * scale
            L.add(f'wing_{tag}_{side}' if tag else f'wing_{side}', f'wing_{side}', at=(cx, cy), pivot=(px, 0.85), parent='hip', behind=True, scale=scale, rot=-sx * rot, alpha=alpha, flash=alpha is None,
                  idle={'rot': 0.035, 'rotSpeed': 1.0 if tag else 1.2, 'phase': phase + (0 if sx < 0 else 1.4)})
    L.add('train', 'train', at=(0, -15), pivot=(0.5, 0.1), parent='hip', behind=True, scale=1.15, idle={'rot': 0.02, 'rotSpeed': 1.1, 'sx': 0.015, 'scaleSpeed': 1.3})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 12, -29), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.4})
        L.add(f'shin_{side}', f'shin_{side}', at=(sx * 12, -10.5), pivot=(0.5, 0.1), parent=f'thigh_{side}')
    L.add('torso', 'torso', at=(0, -57), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('crown_glow', 'crown', at=(0, -90), parent='torso', behind=True, add=True, alpha=0.5, scale=1.6, flash=False, idle={'alpha': 0.3, 'alphaSpeed': 1.8, 'sx': 0.05, 'scaleSpeed': 1.8})
    L.add('crown', 'crown', at=(0, -87), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.1, 'y': 0.6, 'moveSpeed': 1.4})
    L.add('staff', 'staff', at=(-48, -50), pivot=(0.5, 0.5), parent='torso', rot=-1.5708, scale=1.25, idle={'rot': 0.012, 'rotSpeed': 1.2})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 37, -56), pivot=(0.5, 0.1), parent='torso', idle={'rot': 0.035, 'rotSpeed': 1.4, 'phase': 0.7 * sx})
    return L, L.finish(height=461, width=688, center=(0, -60), radius=(150, 120))
