import math

from layout_core import Layout, layout


@layout
def gilded_golem():
    L = Layout('gilded-golem', unit=3.0)
    L.add('hip', None, at=(0, -42), idle={'y': 1.0, 'moveSpeed': 1.5})
    # the sheet's L pieces sit on the left of the screen
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 16, -31), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.5})
        L.add(f'shin_{side}', f'shin_{side}', at=(sx * 17, -12), pivot=(0.5, 0.1), parent=f'thigh_{side}')
    L.add('torso', 'torso', at=(0, -66), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.6})
    L.add('halo_back', 'ring', at=(0, -112), parent='torso', behind=True, alpha=0.9, scale=0.95, flash=False, idle={'sx': 0.04, 'sy': 0.06, 'scaleSpeed': 1.4, 'alpha': 0.1, 'alphaSpeed': 2.0})
    L.add('head', 'head', at=(0, -104), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 0.5, 'moveSpeed': 1.6})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 40, -67), pivot=(0.5, 0.12), parent='torso', idle={'rot': 0.035, 'rotSpeed': 1.4, 'phase': 0.6 * sx})
    L.add('ring_waist', 'ring', at=(0, -72), parent='torso', behind=True, alpha=0.85, scale=1.35, flash=False, idle={'sx': 0.05, 'sy': 0.12, 'scaleSpeed': 1.3, 'rot': 0.03, 'rotSpeed': 0.9, 'alpha': 0.2, 'alphaSpeed': 1.8})
    for i, (img, rx, ry, spd, ph) in enumerate((('crystal_l', 54, 10, 0.9, 0.0), ('crystal_c', 62, 12, 1.1, 2.1), ('crystal_r', 50, 9, 1.3, 4.2))):
        L.add(f'orbit_{i}', img, at=(0, -70), parent='torso', flash=False, idle={'orbitRx': rx, 'orbitRy': ry, 'orbitSpeed': spd, 'phase': ph, 'rot': 0.08, 'rotSpeed': 2})
    return L, L.finish(height=387, width=357, center=(0, -65), radius=(100, 130))
