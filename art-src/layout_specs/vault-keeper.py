from layout_core import Layout, layout


@layout
def vault_keeper():
    L = Layout('vault-keeper', unit=3.8, hover=20)
    L.add('hip', None, at=(0, -40), idle={'y': 0.4, 'moveSpeed': 1.3})
    L.add('cape', 'cape', at=(0, -41), pivot=(0.5, 0.05), parent='hip',
          idle={'sx': 0.012, 'sy': 0.01, 'scaleSpeed': 1.3, 'rot': 0.01, 'rotSpeed': 1.0})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'leg_{side}', f'leg_{side}', at=(sx * 8, -17), pivot=(0.5, 0.1), parent='hip',
              idle={'rot': 0.012, 'rotSpeed': 1.4, 'phase': 0 if side == 'l' else 3.14})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'arm_{side}', f'arm_{side}', at=(sx * 31, -53), pivot=(0.5 - sx * 0.35, 0.1), parent='hip',
              idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 0.8 * sx})
    L.add('torso', 'torso', at=(0, -48), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('crystal', 'crystal', at=(0, -45), parent='hip', scale=0.55, flash=False,
          idle={'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 2.0, 'y': 0.3, 'moveSpeed': 1.8})
    L.add('head', 'head', at=(0, -70), pivot=(0.5, 0.8), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.0, 'y': 0.3, 'moveSpeed': 1.5})
    L.add('key', 'key', at=(40, -24), parent='hip', scale=0.65, rot=0.5, flash=False,
          idle={'rot': 0.05, 'rotSpeed': 1.5, 'y': 0.7, 'moveSpeed': 1.4, 'phase': 1.2})
    return L, L.finish(height=312, width=399, center=(0, -41), radius=(26, 27))
