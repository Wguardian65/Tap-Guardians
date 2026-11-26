from layout_core import Layout, layout


@layout
def deep_wraith():
    L = Layout('deep-wraith', unit=1.3, hover=34)
    L.add('hip', None, at=(0, -120), idle={'y': 4, 'moveSpeed': 1.3})
    tentacles = (
        ('tentacle_5', -54, 0.62, False, 0.9), ('tentacle_3', -34, 0.36, False, 0.2), ('tentacle_1', -12, 0.12, False, 1.6),
        ('tentacle_2', 12, -0.12, True, 2.4), ('tentacle_6', 34, -0.36, True, 3.1), ('tentacle_4', 54, -0.62, True, 4.0),
    )
    for img, x, rot, flip, phase in tentacles:
        h = L.size[img][1] * 1.2
        L.add(img.replace('tentacle_', 'tent_'), img, at=(x * 0.85, -142 + h * 0.47), pivot=(0.3 if flip else 0.7, 0.03), parent='hip', rot=rot, flip=flip, scale=1.2,
              idle={'rot': 0.07, 'rotSpeed': 1.3, 'phase': phase, 'sy': 0.01, 'scaleSpeed': 1.3})
    L.add('robe', 'robe', at=(0, -165), pivot=(0.5, 0.05), parent='hip', idle={'sx': 0.012, 'sy': 0.012, 'scaleSpeed': 1.4, 'rot': 0.012, 'rotSpeed': 1.0})
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'arm_{side}', f'arm_{side}', at=(sx * 66, -200), pivot=(0.5, 0.08), parent='robe', rot=-sx * 0.2, idle={'rot': 0.06, 'rotSpeed': 1.3, 'phase': 0.7 * sx})
    L.add('hood', 'hood', at=(0, -277), pivot=(0.5, 0.85), parent='robe', idle={'rot': 0.025, 'rotSpeed': 1.1, 'y': 2, 'moveSpeed': 1.4})
    return L, L.finish(height=417, width=309, center=(0, -209), radius=(77, 139))
