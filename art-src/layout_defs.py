import math

from layout_core import Layout, layout


@layout
def moss_golem():
    L = Layout('moss-golem', unit=1.0)
    L.add('hip', None, at=(0, -200), idle={'y': 2.5, 'moveSpeed': 1.5})
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 36, -180), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.5, 'phase': 1.0 * sx})
        L.add(f'shin_{side}', f'shin_{side}', at=(sx * 38, -103), pivot=(0.5, 0.1), parent=f'thigh_{side}')
        L.add(f'foot_{side}', f'foot_{side}', at=(sx * 40, -38), pivot=(0.5, 0.2), parent=f'shin_{side}')
    L.add('torso', 'torso', at=(0, -272), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.6})
    L.add('head', 'head', at=(0, -352), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.6})
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 96, -298), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.6 * sx})
        L.add(f'forearm_{side}', f'forearm_{side}', at=(sx * 99, -243), pivot=(0.5, 0.1), parent=f'upper_arm_{side}', idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 1.0 * sx})
        L.add(f'hand_{side}', f'hand_{side}', at=(sx * 99, -188), pivot=(0.5, 0.15), parent=f'forearm_{side}')
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'pauldron_{side}', f'pauldron_{side}', at=(sx * 88, -328), pivot=(0.5, 0.6), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.4})
    return L, L.finish(height=400, width=360, center=(0, -220), radius=(100, 140))


@layout
def corrupted_treant():
    L = Layout('corrupted-treant', unit=0.78)
    L.add('hip', None, at=(0, -240), idle={'y': 3, 'moveSpeed': 1.3})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 56, -203), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.3, 'phase': sx})
        L.add(f'shin_{side}', f'shin_{side}', at=(sx * 58, -119), pivot=(0.5, 0.1), parent=f'thigh_{side}')
        L.add(f'foot_{side}', f'foot_{side}', at=(sx * 62, -40), pivot=(0.5, 0.2), parent=f'shin_{side}')
    L.add('cloak', 'cloak', at=(0, -205), pivot=(0.5, 0.05), parent='hip', idle={'sx': 0.012, 'sy': 0.008, 'scaleSpeed': 1.4, 'rot': 0.012, 'rotSpeed': 1.0})
    L.add('torso', 'torso', at=(0, -350), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.014, 'sx': 0.007, 'scaleSpeed': 1.5})
    L.add('crystal_back', 'crystal_large', at=(0, -480), parent='torso', behind=True, alpha=0.9, idle={'alpha': 0.15, 'alphaSpeed': 2.2, 'sy': 0.04, 'scaleSpeed': 2.0})
    L.add('head', 'head', at=(0, -528), pivot=(0.5, 0.8), parent='torso', idle={'rot': 0.025, 'rotSpeed': 1.0, 'y': 2, 'moveSpeed': 1.5})
    for side, sx in (('l', -1), ('r', 1)):
        L.add(f'forearm_{side}', f'forearm_{side}', at=(sx * 140, -338), pivot=(0.5, 0.08), parent='torso', idle={'rot': 0.05, 'rotSpeed': 1.3, 'phase': sx})
        L.add(f'claw_{side}', f'claw_{side}', at=(sx * 140, -255), pivot=(0.5, 0.1), parent=f'forearm_{side}', idle={'rot': 0.07, 'rotSpeed': 1.8, 'phase': 1 + sx})
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 122, -430), pivot=(0.5, 0.5), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.3, 'phase': 0.5 * sx})
    L.add('moss_front', 'moss_1', at=(0, -250), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.9})
    for i, (x, y) in enumerate(((-96, -520), (100, -520))):
        L.add(f'orb_{i}', 'crystal_small_1' if i == 0 else 'crystal_small_2', at=(0, -420), parent='torso', alpha=0.95, add=False, flash=False,
              idle={'orbitRx': 150 + 10 * i, 'orbitRy': 36, 'orbitSpeed': 1.1, 'phase': math.pi * i, 'alpha': 0.2, 'alphaSpeed': 3})
    return L, L.finish(height=470, width=380, center=(0, -300), radius=(110, 170))


@layout
def thorn_beast():
    L = Layout('thorn-beast', unit=1.1)
    L.add('hip', None, at=(0, -150), idle={'y': 2.5, 'moveSpeed': 1.7})
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * 38, -128), pivot=(0.5, 0.15), parent='hip', idle={'rot': 0.015, 'rotSpeed': 1.7, 'phase': sx})
        L.add(f'shin_{side}', f'shin_{side}', at=(sx * 40, -84), pivot=(0.5, 0.1), parent=f'thigh_{side}')
        L.add(f'foot_{side}', f'foot_{side}', at=(sx * 44, -28), pivot=(0.5, 0.2), parent=f'shin_{side}')
    L.add('pelvis', 'pelvis', at=(0, -158), pivot=(0.5, 0.5), parent='hip')
    L.add('torso', 'torso', at=(0, -226), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.016, 'sx': 0.008, 'scaleSpeed': 1.9})
    L.add('neck', 'neck', at=(0, -300), pivot=(0.5, 0.8), parent='torso', behind=True)
    L.add('horn_l', 'horn_big_l', at=(-52, -346), pivot=(0.8, 0.9), parent='torso', behind=True, idle={'rot': 0.03, 'rotSpeed': 1.5})
    L.add('horn_r', 'horn_big_r', at=(52, -346), pivot=(0.2, 0.9), parent='torso', behind=True, idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': 1})
    L.add('head', 'head', at=(0, -322), pivot=(0.5, 0.8), parent='torso', idle={'rot': 0.035, 'rotSpeed': 1.2, 'y': 1.5, 'moveSpeed': 1.9})
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * 88, -246), pivot=(0.5, 0.2), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.5, 'phase': sx})
        L.add(f'forearm_{side}', f'forearm_{side}', at=(sx * 92, -204), pivot=(0.5, 0.15), parent=f'upper_arm_{side}', idle={'rot': 0.05, 'rotSpeed': 1.5, 'phase': 1 + sx})
        L.add(f'hand_{side}', f'hand_{side}', at=(sx * 92, -165), pivot=(0.5, 0.15), parent=f'forearm_{side}')
        L.add(f'shoulder_{side}', f'shoulder_{side}', at=(sx * 82, -270), pivot=(0.5, 0.6), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.5})
    return L, L.finish(height=380, width=300, center=(0, -210), radius=(100, 140))


@layout
def hollow_wolf():
    L = Layout('hollow-wolf', unit=1.0)
    L.add('hip', None, at=(0, -200), idle={'y': 2.5, 'moveSpeed': 1.9})
    # far legs first so everything else covers them
    for pair, (ux, lx, near) in {'front': (-80, -86, False), 'rear': (78, 70, False)}.items():
        side = 'r'
        L.add(f'{pair}_upper_{side}', f'{pair}_upper_{side}', at=(ux, -150), pivot=(0.5, 0.2), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.9, 'phase': 0 if pair == 'front' else math.pi})
        L.add(f'{pair}_leg_{side}', f'{pair}_leg_{side}', at=(lx, -62), pivot=(0.55, 0.08), parent=f'{pair}_upper_{side}', idle={'rot': 0.03, 'rotSpeed': 1.9, 'phase': 1.0 if pair == 'front' else math.pi + 1.0})
    L.add('tail_root', 'tail_root', at=(158, -250), pivot=(0.2, 0.5), parent='hip', behind=True)
    L.add('tail', 'tail', at=(238, -262), pivot=(0.05, 0.6), parent='tail_root', idle={'rot': 0.09, 'rotSpeed': 1.5, 'phase': 0.5})
    L.add('torso', 'torso', at=(0, -200), pivot=(0.5, 0.8), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.9})
    L.add('heart', 'heart', at=(-38, -192), parent='torso', scale=0.78, add=True, alpha=0.55, flash=False, idle={'alpha': 0.3, 'alphaSpeed': 3.4, 'sx': 0.08, 'sy': 0.08, 'scaleSpeed': 3.4})
    for pair, (ux, lx) in {'front': (-112, -122), 'rear': (110, 100)}.items():
        side = 'l'
        L.add(f'{pair}_upper_{side}', f'{pair}_upper_{side}', at=(ux, -150), pivot=(0.5, 0.2), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.9, 'phase': math.pi if pair == 'front' else 0})
        L.add(f'{pair}_leg_{side}', f'{pair}_leg_{side}', at=(lx, -62), pivot=(0.55, 0.08), parent=f'{pair}_upper_{side}', idle={'rot': 0.03, 'rotSpeed': 1.9, 'phase': math.pi + 1.0 if pair == 'front' else 1.0})
    L.add('shoulder_fur', 'shoulder_fur', at=(-30, -268), parent='torso', behind=True, idle={'rot': 0.012, 'rotSpeed': 1.4})
    L.add('head', 'head', at=(-212, -262), pivot=(0.8, 0.7), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.6, 'y': 2, 'moveSpeed': 1.9})
    L.add('neck_fur', 'neck_fur', at=(-120, -236), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.7, 'phase': 1})
    return L, L.finish(height=300, width=560, center=(-10, -170), radius=(150, 90), )


@layout
def forest_wraith():
    L = Layout('forest-wraith', unit=0.82, hover=34)
    L.add('hip', None, at=(0, -160), idle={'y': 4, 'moveSpeed': 1.4})
    L.add('mist', 'mist_a', at=(0, -250), parent='hip', alpha=0.32, add=True, flash=False, idle={'sx': 0.05, 'sy': 0.04, 'scaleSpeed': 1.3, 'alpha': 0.12, 'alphaSpeed': 1.7, 'rot': 0.03, 'rotSpeed': 0.8})
    L.add('tail_1', 'spirit_tail_1', at=(-42, -78), pivot=(0.5, 0.05), parent='hip', alpha=0.85, idle={'rot': 0.08, 'rotSpeed': 1.5, 'alpha': 0.12, 'alphaSpeed': 2})
    L.add('tail_2', 'spirit_tail_2', at=(44, -80), pivot=(0.5, 0.05), parent='hip', alpha=0.85, idle={'rot': 0.08, 'rotSpeed': 1.5, 'phase': 1.3, 'alpha': 0.12, 'alphaSpeed': 2.3})
    L.add('shroud_l', 'shroud_l', at=(-62, -92), pivot=(0.5, 0.05), parent='hip', idle={'rot': 0.04, 'rotSpeed': 1.3})
    L.add('shroud_r', 'shroud_r', at=(62, -92), pivot=(0.5, 0.05), parent='hip', idle={'rot': 0.04, 'rotSpeed': 1.3, 'phase': 1.7})
    L.add('shroud_c', 'shroud_c', at=(0, -86), pivot=(0.5, 0.05), parent='hip', idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': 0.8, 'sy': 0.015, 'scaleSpeed': 1.6})
    L.add('torso', 'torso', at=(0, -255), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.008, 'scaleSpeed': 1.7})
    L.add('arm_l', 'arm_l', at=(-112, -288), pivot=(0.4, 0.1), parent='torso', idle={'rot': 0.06, 'rotSpeed': 1.4})
    L.add('arm_r', 'arm_r', at=(106, -286), pivot=(0.55, 0.1), parent='torso', idle={'rot': 0.06, 'rotSpeed': 1.4, 'phase': 1.2})
    L.add('chain_swag', 'chain_swag', at=(0, -292), parent='torso', idle={'y': 2, 'moveSpeed': 2.2})
    L.add('chain_hang', 'chain_hang', at=(0, -205), parent='torso', idle={'rot': 0.05, 'rotSpeed': 2.0})
    L.add('collar', 'collar', at=(0, -352), pivot=(0.5, 0.5), parent='torso', idle={'sy': 0.01, 'scaleSpeed': 1.7})
    L.add('shoulder_l', 'shoulder_l', at=(-92, -340), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.4})
    L.add('shoulder_r', 'shoulder_r', at=(92, -340), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 1})
    L.add('hood', 'hood', at=(0, -440), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.025, 'rotSpeed': 1.2, 'y': 2, 'moveSpeed': 1.5})
    L.add('face_shadow', 'face_shadow', at=(0, -440), parent='hood', alpha=0.9, flash=False, idle={'alpha': 0.1, 'alphaSpeed': 2.4})
    L.add('face_skull', 'face_skull', at=(0, -436), parent='hood', alpha=0.0, flash=False, idle={'alpha': 0.45, 'alphaSpeed': 0.9})
    return L, L.finish(height=430, width=300, center=(0, -260), radius=(90, 140))


@layout
def hollow_king():
    L = Layout('hollow-king', unit=1.0)
    L.add('hip', None, at=(0, -215), idle={'y': 2, 'moveSpeed': 1.4})
    L.add('staff', 'staff', at=(-128, -165), pivot=(0.5, 0.95), parent='hip', scale=1.45, idle={'rot': 0.012, 'rotSpeed': 1.2})
    L.add('cape_l', 'cape_l', at=(-62, -222), pivot=(0.5, 0.05), parent='hip', idle={'rot': 0.03, 'rotSpeed': 1.2, 'sy': 0.008, 'scaleSpeed': 1.3})
    L.add('cape_r', 'cape_r', at=(62, -222), pivot=(0.5, 0.05), parent='hip', idle={'rot': 0.03, 'rotSpeed': 1.2, 'phase': 1.5, 'sy': 0.008, 'scaleSpeed': 1.3})
    L.add('thigh_l', 'thigh_l', at=(-32, -178), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.01, 'rotSpeed': 1.4})
    L.add('shin_l', 'shin_l', at=(-32, -98), pivot=(0.5, 0.05), parent='thigh_l')
    L.add('boot_l', 'boot_l', at=(-32, -28), pivot=(0.5, 0.2), parent='shin_l')
    L.add('thigh_r', 'thigh_r', at=(32, -178), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.01, 'rotSpeed': 1.4, 'phase': 1})
    L.add('shin_r', 'shin_l', at=(32, -98), pivot=(0.5, 0.05), parent='thigh_r', flip=True)
    L.add('boot_r', 'boot_r', at=(32, -28), pivot=(0.5, 0.2), parent='shin_r')
    L.add('banner', 'banner', at=(0, -158), pivot=(0.5, 0.05), parent='hip', scale=0.92, idle={'rot': 0.035, 'rotSpeed': 1.5, 'sy': 0.01, 'scaleSpeed': 1.5})
    L.add('torso', 'torso', at=(0, -274), pivot=(0.5, 0.9), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.5})
    L.add('helmet', 'helmet', at=(0, -372), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.4})
    L.add('upper_arm_l', 'upper_arm_l', at=(-80, -284), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.4})
    L.add('forearm_l', 'forearm_l', at=(-86, -244), pivot=(0.5, 0.1), parent='upper_arm_l', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 1})
    L.add('upper_arm_r', 'upper_arm_r', at=(80, -284), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 1.5})
    L.add('forearm_r', 'forearm_r', at=(86, -244), pivot=(0.5, 0.1), parent='upper_arm_r', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 2.2})
    L.add('pauldron_l', 'pauldron_l', at=(-76, -316), pivot=(0.5, 0.6), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.4})
    L.add('pauldron_r', 'pauldron_r', at=(76, -316), pivot=(0.5, 0.6), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.4, 'phase': 1})
    L.add('moss_l', 'moss_1', at=(-72, -336), parent='pauldron_l', idle={'rot': 0.04, 'rotSpeed': 2.0})
    L.add('moss_r', 'moss_3', at=(72, -336), parent='pauldron_r', idle={'rot': 0.04, 'rotSpeed': 2.0, 'phase': 1})
    return L, L.finish(height=440, width=340, center=(0, -240), radius=(90, 150))


def humanoid(L, hip_y, thigh, shin, foot, torso, head, upper, fore, hand, pauld, leg_x=36, arm_x=96):
    """Shared golem skeleton. Each argument after hip_y is (centre_y, pivot_y) or the part's centre y."""
    L.add('hip', None, at=(0, hip_y), idle={'y': 2.5, 'moveSpeed': 1.5})
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'thigh_{side}', f'thigh_{side}', at=(sx * leg_x, thigh), pivot=(0.5, 0.1), parent='hip', idle={'rot': 0.012, 'rotSpeed': 1.5})
        L.add(f'shin_{side}', f'shin_{side}', at=(sx * (leg_x + 2), shin), pivot=(0.5, 0.1), parent=f'thigh_{side}')
        L.add(f'foot_{side}', f'foot_{side}', at=(sx * (leg_x + 4), foot), pivot=(0.5, 0.2), parent=f'shin_{side}')
    L.add('torso', 'torso', at=(0, torso), pivot=(0.5, 0.92), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.6})
    L.add('head', 'head', at=(0, head), pivot=(0.5, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.1, 'y': 1.5, 'moveSpeed': 1.6})
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'upper_arm_{side}', f'upper_arm_{side}', at=(sx * arm_x, upper), pivot=(0.5, 0.15), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.4, 'phase': 0.6 * sx})
        L.add(f'forearm_{side}', f'forearm_{side}', at=(sx * (arm_x + 3), fore), pivot=(0.5, 0.1), parent=f'upper_arm_{side}', idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 1.0 * sx})
        L.add(f'hand_{side}', f'hand_{side}', at=(sx * (arm_x + 3), hand), pivot=(0.5, 0.15), parent=f'forearm_{side}')
    for side, sx in (('r', -1), ('l', 1)):
        L.add(f'pauldron_{side}', f'pauldron_{side}', at=(sx * pauld[0], pauld[1]), pivot=(0.5, 0.6), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.4})


@layout
def crystal_golem():
    L = Layout('crystal-golem', unit=1.0)
    humanoid(L, -200, thigh=-180, shin=-103, foot=-38, torso=-272, head=-352, upper=-298, fore=-243, hand=-188, pauld=(98, -330), leg_x=36, arm_x=112)
    L.add('crystal_glow', 'crystal_large', at=(0, -300), parent='torso', behind=True, alpha=0.0, add=True, flash=False, scale=1.2, idle={'alpha': 0.35, 'alphaSpeed': 2.2})
    return L, L.finish(height=400, width=360, center=(0, -220), radius=(100, 140))


@layout
def shard_colossus():
    L = Layout('shard-colossus', unit=0.95)
    humanoid(L, -214, thigh=-184, shin=-92, foot=-30, torso=-300, head=-410, upper=-330, fore=-258, hand=-182, pauld=(118, -366), leg_x=46, arm_x=136)
    L.add('crown', 'crown_spikes', at=(0, -462), parent='head', behind=True, idle={'y': 1.5, 'moveSpeed': 2.0})
    L.add('chest_crystal', 'chest_crystal', at=(0, -300), parent='torso', scale=0.95, idle={'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 2.0})
    return L, L.finish(height=470, width=400, center=(0, -250), radius=(120, 160))


@layout
def geode_beast():
    L = Layout('geode-beast', unit=0.95)
    L.add('hip', None, at=(0, -205), idle={'y': 2.5, 'moveSpeed': 1.6})
    for pair, (ux, lx, px) in {'front': (-125, -128, -128), 'rear': (92, 95, 92)}.items():
        L.add(f'upper_{pair}_r', f'upper_{pair}_r', at=(ux + (36 if pair == 'front' else -36), -165), pivot=(0.5, 0.2), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.6, 'phase': 0 if pair == 'front' else math.pi})
        L.add(f'lower_{pair}_r', f'lower_{pair}_r', at=(lx + (36 if pair == 'front' else -36), -80), pivot=(0.5, 0.1), parent=f'upper_{pair}_r', idle={'rot': 0.03, 'rotSpeed': 1.6, 'phase': 1.0 if pair == 'front' else math.pi + 1})
        L.add(f'paw_{pair}_r', f'paw_{pair}_r', at=(px + (36 if pair == 'front' else -36), -29), pivot=(0.5, 0.1), parent=f'lower_{pair}_r')
    L.add('tail_base', 'tail_base', at=(178, -232), pivot=(0.1, 0.5), parent='hip', behind=True)
    L.add('tail_mid', 'tail_mid', at=(255, -239), pivot=(0.1, 0.5), parent='tail_base', idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 0.6})
    L.add('tail_tip', 'tail_tip', at=(318, -262), pivot=(0.2, 0.8), parent='tail_mid', idle={'rot': 0.08, 'rotSpeed': 1.5, 'phase': 1.2})
    L.add('torso', 'torso', at=(0, -205), pivot=(0.5, 0.8), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.9})
    L.add('cluster_back', 'cluster_small', at=(130, -285), parent='torso', behind=True)
    for pair, (ux, lx, px) in {'front': (-125, -128, -128), 'rear': (92, 95, 92)}.items():
        L.add(f'upper_{pair}_l', f'upper_{pair}_l', at=(ux, -165), pivot=(0.5, 0.2), parent='torso', idle={'rot': 0.02, 'rotSpeed': 1.6, 'phase': math.pi if pair == 'front' else 0})
        L.add(f'lower_{pair}_l', f'lower_{pair}_l', at=(lx, -80), pivot=(0.5, 0.1), parent=f'upper_{pair}_l', idle={'rot': 0.03, 'rotSpeed': 1.6, 'phase': math.pi + 1 if pair == 'front' else 1.0})
        L.add(f'paw_{pair}_l', f'paw_{pair}_l', at=(px, -29), pivot=(0.5, 0.1), parent=f'lower_{pair}_l')
    L.add('chest_plate', 'chest_plate', at=(-100, -190), parent='torso', scale=1.0, behind=True)
    L.add('neck_fur', 'neck_fur', at=(-135, -240), parent='torso', scale=1.3, idle={'rot': 0.03, 'rotSpeed': 1.7, 'phase': 1})
    L.add('jaw', 'jaw', at=(-205, -205), pivot=(0.8, 0.2), parent='torso', idle={'rot': 0.04, 'rotSpeed': 1.3})
    L.add('horn_l', 'horn_big_l', at=(-150, -322), pivot=(0.3, 0.9), parent='torso', behind=True, idle={'rot': 0.03, 'rotSpeed': 1.5})
    L.add('horn_r', 'horn_big_r', at=(-190, -312), pivot=(0.7, 0.9), parent='torso', behind=True, idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': 1})
    L.add('head', 'head', at=(-205, -247), pivot=(0.8, 0.7), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.5, 'y': 2, 'moveSpeed': 1.9})
    return L, L.finish(height=360, width=560, center=(0, -170), radius=(150, 100))


@layout
def shardling():
    L = Layout('shardling', unit=1.9, hover=40)
    L.add('hip', None, at=(0, -110), idle={'y': 3.5, 'moveSpeed': 1.5})
    L.add('aura', 'aura_1', at=(0, -110), parent='hip', alpha=0.75, add=True, flash=False, scale=1.35, idle={'alpha': 0.2, 'alphaSpeed': 2.4, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 2.4})
    L.add('trail', 'trail_1', at=(0, -110), parent='hip', alpha=0.7, add=True, flash=False, scale=1.1, idle={'spin': 0.9, 'alpha': 0.2, 'alphaSpeed': 1.6})
    L.add('ring_back', 'ring_2', at=(0, -112), parent='hip', alpha=0.85, flash=False, scale=1.15, idle={'sx': 0.05, 'scaleSpeed': 1.4, 'rot': 0.05, 'rotSpeed': 0.9})
    L.add('shell_top', 'shell_1', at=(0, -158), pivot=(0.5, 0.9), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.3, 'y': -1.5, 'moveSpeed': 1.7, 'phase': 1})
    L.add('ring_front', 'ring_3', at=(0, -104), parent='hip', alpha=0.9, flash=False, scale=1.0, idle={'sx': 0.06, 'sy': 0.12, 'scaleSpeed': 1.5, 'rot': 0.04, 'rotSpeed': 1.0, 'phase': 1})
    L.add('shell_l', 'shell_2a', at=(-76, -108), pivot=(0.8, 0.5), parent='hip', idle={'rot': 0.03, 'rotSpeed': 1.5, 'x': 1.5, 'moveSpeed': 1.8})
    L.add('shell_r', 'shell_2b', at=(76, -108), pivot=(0.2, 0.5), parent='hip', idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': 1.5, 'x': -1.5, 'moveSpeed': 1.8})
    L.add('core', 'core', at=(0, -110), parent='hip', idle={'sx': 0.025, 'sy': 0.025, 'scaleSpeed': 2.6})
    L.add('shell_bottom', 'shell_3', at=(0, -52), pivot=(0.5, 0.2), parent='hip', idle={'rot': 0.02, 'rotSpeed': 1.4, 'y': 1.5, 'moveSpeed': 1.9})
    L.add('shards', 'ring_1', at=(0, -112), parent='hip', alpha=0.9, flash=False, scale=1.2, idle={'sx': 0.08, 'sy': 0.08, 'scaleSpeed': 1.1, 'rot': 0.08, 'rotSpeed': 0.7})
    for i, (img, rx, ry, spd, ph) in enumerate((('spike_large', 105, 28, 1.0, 0.0), ('spike_medium', 118, 32, 1.3, 2.1), ('spike_small', 96, 24, 1.6, 4.2), ('spike_medium', 110, 30, 0.9, 5.3))):
        L.add(f'orbit_{i}', img, at=(0, -112), parent='hip', flash=False, idle={'orbitRx': rx, 'orbitRy': ry, 'orbitSpeed': spd, 'phase': ph, 'rot': 0.1, 'rotSpeed': 2})
    return L, L.finish(height=300, width=400, center=(0, -150), radius=(110, 110))


@layout
def crystal_elemental():
    L = Layout('crystal-elemental', unit=1.9, hover=36)
    L.add('hip', None, at=(0, -130), idle={'y': 3.5, 'moveSpeed': 1.4})
    L.add('aura', 'aura_1', at=(0, -140), parent='hip', alpha=0.7, add=True, flash=False, scale=1.5, idle={'alpha': 0.2, 'alphaSpeed': 2.0, 'sx': 0.06, 'scaleSpeed': 2.0})
    L.add('aura_b', 'aura_3', at=(0, -140), parent='hip', alpha=0.6, add=True, flash=False, scale=1.2, idle={'alpha': 0.25, 'alphaSpeed': 1.5, 'phase': 1.2, 'sy': 0.1, 'scaleSpeed': 1.5})
    L.add('tail_a', 'tail_1', at=(-26, -70), pivot=(0.5, 0.05), parent='hip', alpha=0.9, flash=False, idle={'rot': 0.12, 'rotSpeed': 1.4, 'alpha': 0.1, 'alphaSpeed': 2})
    L.add('tail_b', 'tail_2', at=(30, -66), pivot=(0.5, 0.05), parent='hip', alpha=0.9, flash=False, idle={'rot': 0.12, 'rotSpeed': 1.4, 'phase': 1.5, 'alpha': 0.1, 'alphaSpeed': 2.3})
    L.add('crystals_back', 'crystal_large', at=(0, -205), parent='hip', scale=1.1, idle={'sy': 0.03, 'scaleSpeed': 1.8})
    L.add('crystal_l', 'crystal_medium', at=(-62, -180), parent='hip', idle={'rot': 0.05, 'rotSpeed': 1.7})
    L.add('crystal_r', 'crystal_medium', at=(62, -180), parent='hip', flip=True, idle={'rot': 0.05, 'rotSpeed': 1.7, 'phase': 1.5})
    L.add('arm_l', 'arm_l', at=(-96, -120), pivot=(0.8, 0.1), parent='hip', idle={'rot': 0.06, 'rotSpeed': 1.4})
    L.add('arm_r', 'arm_r', at=(96, -120), pivot=(0.2, 0.1), parent='hip', idle={'rot': 0.06, 'rotSpeed': 1.4, 'phase': 1.3})
    L.add('ring_big', 'ring_large', at=(0, -135), parent='hip', rot=-0.1, flash=False, idle={'rot': 0.03, 'rotSpeed': 1.0, 'sy': 0.08, 'scaleSpeed': 1.3})
    L.add('core', 'core', at=(0, -140), parent='hip', idle={'sx': 0.03, 'sy': 0.03, 'scaleSpeed': 2.4})
    L.add('ring_mid', 'ring_medium', at=(0, -142), parent='hip', rot=0.18, flash=False, idle={'rot': 0.04, 'rotSpeed': 1.2, 'sy': 0.1, 'scaleSpeed': 1.7, 'phase': 1})
    L.add('ring_tiny', 'ring_small', at=(0, -165), parent='hip', rot=-0.12, flash=False, idle={'rot': 0.06, 'rotSpeed': 1.5, 'sy': 0.12, 'scaleSpeed': 2.1, 'phase': 2})
    for i, (img, rx, ry, spd, ph) in enumerate((('orbit_1', 110, 36, 0.8, 0.0), ('orbit_2', 100, 30, 1.1, 1.6), ('orbit_3', 120, 38, 0.9, 3.4), ('orbit_4', 90, 28, 1.3, 5.0))):
        L.add(f'orbit_{i}', img, at=(0, -140), parent='hip', flash=False, idle={'orbitRx': rx, 'orbitRy': ry, 'orbitSpeed': spd, 'phase': ph, 'rot': 0.1, 'rotSpeed': 2})
    return L, L.finish(height=300, width=330, center=(0, -150), radius=(100, 110))


@layout
def prism_serpent():
    L = Layout('prism-serpent', unit=1.3)
    L.add('hip', None, at=(0, -60), idle={'y': 2, 'moveSpeed': 1.3})
    L.add('tail_base', 'tail_base', at=(150, -44), pivot=(0.1, 0.5), parent='hip', idle={'y': 2, 'moveSpeed': 1.5, 'phase': 1.5})
    L.add('tail_mid', 'tail_mid', at=(280, -52), pivot=(0.05, 0.5), parent='hip', rot=-1.3, idle={'rot': 0.06, 'rotSpeed': 1.5, 'phase': 1.8})
    L.add('tail_tip', 'tail_tip', at=(280 + 231, -52), pivot=(0.05, 0.6), parent='tail_mid', rot=-1.0, idle={'rot': 0.09, 'rotSpeed': 1.5, 'phase': 2.4})
    L.add('fin_tail', 'fin_tail', at=(280 + 110, -90), pivot=(0.2, 0.9), parent='tail_mid', behind=True, idle={'rot': 0.05, 'rotSpeed': 1.3})
    for i, (img, x, y) in enumerate((('seg_1', 96, -42), ('seg_2', 52, -43), ('seg_3', 6, -41), ('seg_4', -40, -47))):
        L.add(img, img, at=(x, y), parent='hip', idle={'y': 3, 'moveSpeed': 1.5, 'phase': 0.8 * (4 - i)})
    L.add('fin_back_1', 'fin_back_1', at=(80, -112), pivot=(0.2, 0.9), parent='hip', behind=True, idle={'rot': 0.05, 'rotSpeed': 1.4})
    L.add('fin_back_2', 'fin_back_2', at=(-20, -105), pivot=(0.2, 0.9), parent='hip', behind=True, idle={'rot': 0.05, 'rotSpeed': 1.4, 'phase': 1})
    L.add('neck', 'neck', at=(-90, -135), pivot=(0.5, 0.9), parent='hip', idle={'rot': 0.03, 'rotSpeed': 1.1, 'x': 2, 'moveSpeed': 1.2})
    L.add('fin_head_l', 'fin_head_l', at=(-75, -250), pivot=(0.8, 0.9), parent='neck', behind=True, idle={'rot': 0.05, 'rotSpeed': 1.6})
    L.add('head', 'head', at=(-120, -240), pivot=(0.8, 0.8), parent='neck', idle={'rot': 0.03, 'rotSpeed': 1.0, 'y': 2, 'moveSpeed': 1.3})
    L.add('jaw', 'jaw', at=(-190, -222), pivot=(0.9, 0.2), parent='head', idle={'rot': 0.05, 'rotSpeed': 1.3})
    return L, L.finish(height=330, width=640, center=(0, -150), radius=(150, 100))
