from layout_core import Layout, layout


@layout
def rift_walker():
    L = Layout('rift-walker', unit=1.4, hover=34)
    f = 3.8 / 1.4
    tw, th = L.size['torso']
    _, lowh = L.size['lower']
    _, hh = L.size['head']
    _, cah = L.size['cloak']
    lower_c = -lowh / 2
    torso_bottom = -lowh + 24
    torso_c = torso_bottom - th / 2
    torso_top = torso_bottom - th
    head_c = torso_top + 18 - hh / 2

    L.add('hip', None, at=(0, 0), idle={'y': 0.5 * f, 'x': 0.25 * f, 'moveSpeed': 1.2})
    L.add('floor_rift', 'floor', at=(0, -2), parent='hip', alpha=0.85, add=True, flash=False, scale=1.0,
          idle={'alpha': 0.15, 'alphaSpeed': 1.8, 'sx': 0.05, 'sy': 0.12, 'scaleSpeed': 1.8})
    L.add('cloak', 'cloak', at=(0, torso_top + 20 + cah / 2), pivot=(0.5, 0.05), parent='hip',
          idle={'sx': 0.012, 'sy': 0.01, 'scaleSpeed': 1.3, 'rot': 0.01, 'rotSpeed': 1.0})
    L.add('lower', 'lower', at=(0, lower_c), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.01, 'rotSpeed': 1.1, 'phase': 0.7})
    for side, sx in (('l', -1), ('r', 1)):
        _, ah = L.size[f'arm_{side}']
        asc = 0.8 if side == 'l' else 1.0
        L.add(f'arm_{side}', f'arm_{side}', scale=asc, at=(sx * (tw / 2 + 4), torso_top + 20 + ah * asc / 2), pivot=(0.5 - sx * 0.2, 0.1), parent='hip',
              idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 0.8 * sx})
    L.add('torso', 'torso', at=(0, torso_c), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('rift_ring', 'ring', at=(0, torso_c), parent='hip', alpha=0.9, add=True, flash=False, scale=1.0,
          idle={'spin': 0.7, 'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 2.0})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'shoulder_{side}', f'shoulder_{side}', at=(sx * (tw / 2 - 2), torso_top + 14), parent='hip', scale=0.9)
    L.add('head', 'head', at=(0, head_c), pivot=(0.5, 0.8), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.0, 'y': 0.3 * f, 'moveSpeed': 1.5})
    L.add('shard_a', 'shard_a', at=(-(tw / 2 + 60), torso_top - 20), parent='hip', flash=False,
          idle={'y': 2 * f, 'moveSpeed': 1.3, 'rot': 0.08, 'rotSpeed': 1.1})
    L.add('shard_b', 'shard_b', at=(tw / 2 + 55, torso_top + 10), parent='hip', flash=False,
          idle={'y': 2 * f, 'moveSpeed': 1.7, 'rot': 0.08, 'rotSpeed': 1.4, 'phase': 1.3})
    return L, L.finish(height=380, width=395, center=(0, -50), radius=(62, 76))
