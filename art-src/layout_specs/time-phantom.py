from layout_core import Layout, layout


@layout
def time_phantom():
    L = Layout('time-phantom', unit=1.0, hover=36)
    _, lowh = L.size['lower']
    tw, th = L.size['torso']
    _, hh = L.size['head']
    robe_top = -lowh
    torso_bottom = robe_top + 40
    torso_top = torso_bottom - th
    head_bottom = torso_top + 20
    shoulder_y = torso_top + 28

    L.add('hip', None, at=(0, 0), idle={'y': 0.5 * 3.6, 'x': 0.25 * 3.6, 'moveSpeed': 1.2})
    L.add('aura', 'fx', at=(0, (torso_top + torso_bottom) / 2), parent='hip', alpha=0.55, add=True, flash=False, scale=1.8,
          idle={'alpha': 0.25, 'alphaSpeed': 2.0, 'sx': 0.06, 'sy': 0.06, 'scaleSpeed': 2.0})
    L.add('clock_ring', 'ring', at=(0, torso_top + 30), parent='hip', alpha=0.95, flash=False, scale=1.9,
          idle={'rot': 0.04, 'rotSpeed': 0.9, 'sx': 0.03, 'sy': 0.05, 'scaleSpeed': 1.4})
    L.add('tail_b', 'tail', at=(82, robe_top + 70), parent='hip', flip=True, scale=0.9, alpha=0.9,
          idle={'rot': 0.05, 'rotSpeed': 1.0, 'phase': 1.6, 'sx': 0.03, 'scaleSpeed': 1.3})
    L.add('tail_a', 'tail', at=(-82, robe_top + 50), parent='hip',
          idle={'rot': 0.04, 'rotSpeed': 1.1, 'sx': 0.03, 'sy': 0.02, 'scaleSpeed': 1.5})
    for side, sx in (('l', -1), ('r', 1)):
        _, ch_ = L.size[f'cape_{side}']
        L.add(f'cape_{side}', f'cape_{side}', at=(sx * (tw / 2 + 4), shoulder_y + ch_ * 0.45), pivot=(0.5, 0.05), parent='hip',
              idle={'rot': 0.03, 'rotSpeed': 1.2, 'phase': 0.9 * sx, 'sy': 0.02, 'scaleSpeed': 1.4})
    L.add('lower', 'lower', at=(0, -lowh / 2), pivot=(0.5, 0.5), parent='hip', idle={'sx': 0.012, 'sy': 0.008, 'scaleSpeed': 1.3})
    for side, sx in (('l', -1), ('r', 1)):
        aw, ah = L.size[f'arm_{side}']
        L.add(f'arm_{side}', f'arm_{side}', at=(sx * (tw / 2 - 6), shoulder_y + ah * 0.4), pivot=(0.5 - sx * 0.25, 0.1), parent='hip',
              idle={'rot': 0.03, 'rotSpeed': 1.3, 'phase': 0.8 * sx})
    L.add('torso', 'torso', at=(0, torso_bottom - th / 2), pivot=(0.5, 0.9), parent='hip',
          idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('head', 'head', at=(0, head_bottom - hh / 2), pivot=(0.5, 0.8), parent='hip',
          idle={'rot': 0.02, 'rotSpeed': 1.0, 'y': 1.0, 'moveSpeed': 1.5})
    L.add('gear', 'gear', at=(0, torso_top + th * 0.6), parent='hip', scale=0.8, flash=False,
          idle={'orbitRx': 60, 'orbitRy': 22, 'orbitSpeed': 1.0, 'rot': 0.12, 'rotSpeed': 1.6})
    return L, L.finish(height=414, width=389, center=(0, -150), radius=(92, 120))
