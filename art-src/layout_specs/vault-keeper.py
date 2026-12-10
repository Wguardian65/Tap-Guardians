from layout_core import Layout, layout


@layout
def vault_keeper():
    L = Layout('vault-keeper', unit=1.3, hover=20)
    f = 3.8 / 1.3
    tw, th = L.size['torso']
    _, hh = L.size['head']
    _, fh = L.size['foot_l']
    _, lh = L.size['leg_l']
    foot_c = -fh / 2
    leg_top = -fh + 14 - lh
    torso_bottom = leg_top + 22
    torso_c = torso_bottom - th / 2
    torso_top = torso_bottom - th
    head_c = torso_top + 14 - hh / 2
    _, cah = L.size['cape']

    L.add('hip', None, at=(0, 0), idle={'y': 0.4 * f, 'moveSpeed': 1.3})
    L.add('aura', 'fx', at=(0, torso_c), parent='hip', alpha=0.4, add=True, flash=False, scale=1.8,
          idle={'alpha': 0.15, 'alphaSpeed': 1.8, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.8})
    L.add('cape', 'cape', at=(0, torso_top + 28 + cah / 2), pivot=(0.5, 0.05), parent='hip',
          idle={'sx': 0.012, 'sy': 0.01, 'scaleSpeed': 1.3, 'rot': 0.01, 'rotSpeed': 1.0})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'leg_{side}', f'leg_{side}', at=(sx * 36, leg_top + lh / 2), pivot=(0.5, 0.1), parent='hip',
              idle={'rot': 0.012, 'rotSpeed': 1.4, 'phase': 0 if side == 'l' else 3.14})
        L.add(f'foot_{side}', f'foot_{side}', at=(sx * 38, foot_c), parent='hip')
    for side, sx in (('l', -1), ('r', 1)):
        _, ah = L.size[f'arm_{side}']
        L.add(f'arm_{side}', f'arm_{side}', at=(sx * (tw / 2 + 8), torso_top + 10 + ah / 2), pivot=(0.5 - sx * 0.2, 0.1), parent='hip',
              idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 0.8 * sx})
    L.add('torso', 'torso', at=(0, torso_c), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('key', 'key', at=(88, leg_top + 30), parent='hip', scale=0.7, rot=0.25, flash=False,
          idle={'rot': 0.05, 'rotSpeed': 1.5, 'y': 0.7 * f, 'moveSpeed': 1.4, 'phase': 1.2})
    L.add('head', 'head', at=(0, head_c), pivot=(0.5, 0.8), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.0, 'y': 0.3 * f, 'moveSpeed': 1.5})
    L.add('crystal', 'crystal', at=(tw / 2 + 24, torso_top - 28), parent='hip', scale=0.6, flash=False,
          idle={'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 2.0, 'y': 1.5 * f, 'moveSpeed': 1.8})
    return L, L.finish(height=312, width=399, center=(0, -41), radius=(70, 72))
