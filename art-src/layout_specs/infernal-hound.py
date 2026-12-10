import math

from layout_core import Layout, layout


@layout
def infernal_hound():
    L = Layout('infernal-hound', unit=1.45)
    L.add('hip', None, at=(0, -110), idle={'y': 1.8, 'moveSpeed': 1.9})
    legs = {'front': {'r': -32, 'l': -62}, 'rear': {'r': 44, 'l': 74}}
    for pair, xs in legs.items():
        side = 'r'
        L.add(f'{pair}_upper_{side}', f'{pair}_upper_{side}', at=(xs[side], -69), pivot=(0.5, 0.15), parent='hip',
              idle={'rot': 0.02, 'rotSpeed': 1.9, 'phase': 0 if pair == 'front' else math.pi})
        L.add(f'{pair}_leg_{side}', f'{pair}_leg_{side}', at=(xs[side] + (7 if pair == 'front' else 0), -27), pivot=(0.55, 0.1), parent=f'{pair}_upper_{side}',
              idle={'rot': 0.03, 'rotSpeed': 1.9, 'phase': 1.0 if pair == 'front' else math.pi + 1.0})
    L.add('tail', 'tail', at=(108, -148), pivot=(0.4, 0.95), parent='hip', behind=True,
          idle={'rot': 0.07, 'rotSpeed': 1.5, 'phase': 0.5, 'sy': 0.03, 'scaleSpeed': 2.4})
    L.add('tail_flame', 'tail_flame', at=(126, -166), pivot=(0.3, 0.9), parent='hip', behind=True, alpha=0.85, flash=False,
          idle={'rot': 0.08, 'rotSpeed': 2.0, 'phase': 1.2, 'alpha': 0.2, 'alphaSpeed': 3.0})
    L.add('torso', 'torso', at=(0, -110), pivot=(0.5, 0.8), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.9})
    for pair, xs in legs.items():
        side = 'l'
        L.add(f'{pair}_upper_{side}', f'{pair}_upper_{side}', at=(xs[side], -69), pivot=(0.5, 0.15), parent='torso',
              idle={'rot': 0.02, 'rotSpeed': 1.9, 'phase': math.pi if pair == 'front' else 0})
        L.add(f'{pair}_leg_{side}', f'{pair}_leg_{side}', at=(xs[side] + (7 if pair == 'front' else 0), -27), pivot=(0.55, 0.1), parent=f'{pair}_upper_{side}',
              idle={'rot': 0.03, 'rotSpeed': 1.9, 'phase': math.pi + 1.0 if pair == 'front' else 1.0})
    L.add('mane_2', 'mane_2', at=(-50, -168), pivot=(0.5, 0.85), parent='torso', behind=True,
          idle={'rot': 0.05, 'rotSpeed': 2.1, 'sy': 0.04, 'scaleSpeed': 2.6})
    L.add('mane_3', 'mane_3', at=(-4, -160), pivot=(0.5, 0.85), parent='torso', behind=True,
          idle={'rot': 0.05, 'rotSpeed': 2.3, 'phase': 1.1, 'sy': 0.04, 'scaleSpeed': 2.8})
    L.add('head', 'head', at=(-118, -136), pivot=(0.8, 0.7), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.6, 'y': 1.5, 'moveSpeed': 1.9})
    for side, x in (('l', -112), ('r', -90)):
        L.add(f'horn_{side}', f'horn_{side}', at=(x, -190), pivot=(0.5, 0.9), parent='head', behind=True,
              idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': 1.0 if side == 'r' else 0})
    L.add('mane_1', 'mane_1', at=(-72, -148), pivot=(0.5, 0.9), parent='torso', idle={'rot': 0.06, 'rotSpeed': 2.2, 'phase': 0.7, 'sy': 0.05, 'scaleSpeed': 2.5})
    return L, L.finish(height=322, width=458, center=(0, -161), radius=(150, 110))
