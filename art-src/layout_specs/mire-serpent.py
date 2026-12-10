from layout_core import Layout, layout


@layout
def mire_serpent():
    L = Layout('mire-serpent', unit=2.9)
    L.add('hip', None, at=(0, -22), idle={'y': 0.8, 'moveSpeed': 1.3})
    L.add('drip', 'drip', at=(80, -16), parent='hip', alpha=0.85, flash=False, idle={'alpha': 0.15, 'alphaSpeed': 2.0, 'sy': 0.05, 'scaleSpeed': 1.6})
    L.add('tail', 'tail', at=(-92, -16), pivot=(0.95, 0.6), parent='hip', idle={'rot': 0.07, 'rotSpeed': 1.5, 'phase': 1.6})
    L.add('fin_dorsal', 'fin_dorsal', at=(-40, -44), pivot=(0.5, 0.9), parent='hip', behind=True, idle={'rot': 0.04, 'rotSpeed': 1.4})
    L.add('fin_side', 'fin_side', at=(14, -46), pivot=(0.2, 0.9), parent='hip', behind=True, scale=0.8, idle={'rot': 0.05, 'rotSpeed': 1.6, 'phase': 1})
    L.add('body_1', 'body_1', at=(-48, -22), parent='hip', idle={'y': 1.2, 'moveSpeed': 1.5, 'phase': 1.6})
    L.add('body_2', 'body_2', at=(8, -22), parent='hip', idle={'y': 1.2, 'moveSpeed': 1.5, 'phase': 0.8})
    # Child offsets live in the neck's unrotated frame; the head cancels the neck's rest rotation.
    L.add('neck', 'body_2', at=(65, -27), pivot=(0.08, 0.6), parent='hip', scale=0.8, rot=-1.2, idle={'rot': 0.03, 'rotSpeed': 1.1, 'x': 0.8, 'moveSpeed': 1.2})
    L.add('frill', 'frill', at=(88, -44), pivot=(0.5, 0.9), parent='neck', behind=True, rot=1.0, idle={'rot': 0.04, 'rotSpeed': 1.5})
    L.add('head', 'head', at=(116, -39), pivot=(0.15, 0.6), parent='neck', rot=1.1, idle={'rot': 0.03, 'rotSpeed': 1.0, 'y': 0.8, 'moveSpeed': 1.3})
    return L, L.finish(height=264, width=650, center=(0, -45), radius=(170, 90))
