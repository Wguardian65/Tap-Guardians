from layout_core import Layout, layout


@layout
def abyssal_serpent():
    L = Layout('abyssal-serpent', unit=1.2, hover=0)

    def put(name, img, x, y, parent='hip', px=0.5, py=0.5, rot=0.0, **kw):
        # The sheet art faces right; positions are authored that way and mirrored so the serpent faces left.
        L.add(name, img, at=(-x, y), pivot=(1 - px, py), parent=parent, rot=-rot, flip=True, **kw)

    L.add('hip', None, at=(0, -40), idle={'y': 2, 'moveSpeed': 1.3})
    put('fin_neck', 'fin_l_big', 88, -168, behind=True, px=0.9, py=0.8, scale=1.3, idle={'rot': 0.03, 'rotSpeed': 1.5})
    put('fin_dorsal_1', 'fin_r_big', -6, -84, behind=True, px=0.8, py=0.9, scale=1.2, idle={'rot': 0.03, 'rotSpeed': 1.4, 'phase': 0.3})
    put('fin_dorsal_2', 'fin_r_small', -62, -70, behind=True, px=0.8, py=0.9, idle={'rot': 0.03, 'rotSpeed': 1.5, 'phase': 1.0})
    put('tail_base', 'tail_base', -130, -38, px=0.95, rot=0.04, idle={'rot': 0.02, 'rotSpeed': 1.4, 'phase': 1.0})
    put('tail_tip', 'tail_tip', -210, -46, px=0.95, rot=0.22, parent='tail_base', idle={'rot': 0.025, 'rotSpeed': 1.5, 'phase': 1.6})
    segs = (('seg_5', -78, -32), ('seg_4', -52, -36), ('seg_3', -20, -38), ('seg_2', 20, -38), ('seg_1', 66, -38))
    for i, (img, x, y) in enumerate(segs):
        put(img, img, x, y, idle={'y': 2.5, 'moveSpeed': 1.4, 'phase': 0.6 * (5 - i)})
    for i, (x, y) in enumerate(((104, -92), (99, -128), (97, -164), (100, -200), (108, -236)), 1):
        put(f'neck_{i}', f'neck_{i}', x, y, py=0.9, scale=1.4, idle={'rot': 0.012, 'rotSpeed': 1.2, 'phase': 0.5 * i})
    put('head', 'head', 144, -290, px=0.2, py=0.7, idle={'rot': 0.02, 'rotSpeed': 1.1, 'y': 2, 'moveSpeed': 1.4, 'phase': 2.8})
    return L, L.finish(height=406, width=550, center=(0, -203), radius=(137, 135))
