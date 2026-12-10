import math

from layout_core import Layout, layout


@layout
def glacial_wolf():
    L = Layout('glacial-wolf', unit=1.7)
    L.add('hip', None, at=(0, -120), idle={'y': 2.5, 'moveSpeed': 1.8})
    L.add('tail', 'tail', at=(92, -100), pivot=(0.8, 0.12), parent='hip', behind=True, idle={'rot': 0.08, 'rotSpeed': 1.5, 'phase': 0.5})
    for i, (x, y, rot) in enumerate(((-42, -190, -0.4), (-24, -206, -0.2), (0, -212, 0.0), (24, -206, 0.2), (42, -190, 0.4))):
        L.add(f'spike_{i}', f'icicle_{i + 1}', at=(x, y), pivot=(0.5, 0.85), parent='hip', behind=True, rot=rot, idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': i * 0.9})
    for side, sx, ph in (('l', -1, math.pi), ('r', 1, 0.0)):
        L.add(f'rear_leg_{side}', f'rear_leg_{side}', at=(sx * 86, -46), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.025, 'rotSpeed': 1.9, 'phase': ph})
    L.add('mane_back', 'mane_back', at=(0, -104), parent='hip', scale=1.3, idle={'sy': 0.012, 'scaleSpeed': 1.9})
    for side, sx, ph in (('l', -1, 0.0), ('r', 1, math.pi)):
        L.add(f'front_leg_{side}', f'front_leg_{side}', at=(sx * 46, -46), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.025, 'rotSpeed': 1.9, 'phase': ph})
    L.add('mane_front', 'mane_front', at=(0, -112), pivot=(0.5, 0.2), parent='hip', idle={'sy': 0.014, 'sx': 0.006, 'scaleSpeed': 1.9})
    L.add('ruff', 'ruff', at=(0, -178), pivot=(0.5, 0.7), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.5, 'phase': 0.8})
    L.add('head', 'head', at=(0, -176), pivot=(0.5, 0.75), parent='ruff', idle={'rot': 0.035, 'rotSpeed': 1.6, 'y': 2, 'moveSpeed': 1.9})
    return L, L.finish(height=394, width=396, center=(0, -118), radius=(140, 100))
