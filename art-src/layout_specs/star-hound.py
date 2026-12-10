from layout_core import Layout, layout


def _at(x0, y0, x1, y1):
    """Sheet-pixel box of a window -> design position (centre) with the paws at y=0."""
    return ((x0 + x1) / 2 - 110, (y0 + y1) / 2 - 126)


@layout
def star_hound():
    L = Layout('star-hound', unit=2.7)
    L.add('hip', None, at=(40, -62), idle={'y': 1.0, 'moveSpeed': 1.9})
    L.add('tail', 'tail', at=_at(138, 42, 218, 123), pivot=(0.08, 0.3), parent='hip', behind=True, idle={'rot': 0.07, 'rotSpeed': 1.5, 'phase': 0.5})
    L.add('torso', 'torso', at=_at(64, 9, 172, 102), pivot=(0.5, 0.8), parent='hip', idle={'sy': 0.012, 'sx': 0.006, 'scaleSpeed': 1.9})
    L.add('rear_legs', 'rear_legs', at=_at(96, 78, 184, 133), pivot=(0.55, 0.05), parent='hip', idle={'rot': 0.018, 'rotSpeed': 1.9, 'phase': 3.14})
    L.add('front_legs', 'front_legs', at=_at(35, 76, 100, 133), pivot=(0.7, 0.05), parent='torso', idle={'rot': 0.018, 'rotSpeed': 1.9})
    L.add('head', 'head', at=_at(21, 9, 70, 82), pivot=(0.9, 0.85), parent='torso', idle={'rot': 0.03, 'rotSpeed': 1.6, 'y': 1.0, 'moveSpeed': 1.9})
    return L, L.finish(height=316, width=532, center=(0, -59), radius=(150, 100))
