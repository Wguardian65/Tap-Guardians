import math

from layout_core import Layout, layout


@layout
def dune_stalker():
    L = Layout('dune-stalker', unit=1.7)
    L.add('hip', None, at=(0, -118), idle={'y': 2.5, 'moveSpeed': 1.7})
    L.add('tail_base', 'tail_base', at=(-90, -125), pivot=(0.85, 0.9), parent='hip', behind=True, idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 0.6})
    L.add('tail_tuft', 'tail_tuft', at=(-130, -190), pivot=(0.9, 0.85), parent='tail_base', idle={'rot': 0.08, 'rotSpeed': 1.5, 'phase': 1.3})
    L.add('front_leg_r', 'front_leg_r', at=(22, -57), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.7, 'phase': math.pi})
    L.add('hind_upper_r', 'hind_upper_r', at=(-18, -86), pivot=(0.5, 0.2), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.7, 'phase': 0})
    L.add('hind_lower_r', 'hind_lower_r', at=(-18, -31), pivot=(0.5, 0.1), parent='hind_upper_r', idle={'rot': 0.03, 'rotSpeed': 1.7, 'phase': 1.0})
    L.add('torso', 'torso', at=(0, -118), pivot=(0.5, 0.8), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.9})
    L.add('hind_upper_l', 'hind_upper_l', at=(-54, -86), pivot=(0.5, 0.2), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.7, 'phase': math.pi})
    L.add('hind_lower_l', 'hind_lower_l', at=(-50, -31), pivot=(0.5, 0.1), parent='hind_upper_l', idle={'rot': 0.03, 'rotSpeed': 1.7, 'phase': math.pi + 1.0})
    L.add('front_leg_l', 'front_leg_l', at=(58, -62), pivot=(0.5, 0.1), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.7, 'phase': 0})
    L.add('horn_l', 'horn_l', at=(2, -208), pivot=(0.5, 0.9), parent='torso', behind=True, rot=-0.2, idle={'rot': 0.03, 'rotSpeed': 1.5})
    L.add('horn_r', 'horn_r', at=(92, -208), pivot=(0.5, 0.9), parent='torso', behind=True, rot=0.2, idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': 1})
    L.add('chest_plate', 'chest_plate', at=(30, -120), parent='torso', rot=0.35, idle={'rot': 0.02, 'rotSpeed': 1.4})
    L.add('head', 'head', at=(46, -165), pivot=(0.5, 0.7), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.5, 'y': 2, 'moveSpeed': 1.9})
    L.add('mane', 'mane', at=(46, -120), pivot=(0.5, 0.2), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.7, 'phase': 1})
    return L, L.finish(height=406, width=478, center=(0, -120), radius=(150, 110))
