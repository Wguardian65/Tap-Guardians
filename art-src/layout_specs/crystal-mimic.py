from layout_core import Layout, layout


@layout
def crystal_mimic():
    L = Layout('crystal-mimic', unit=1.7)
    f = 3.3
    cw, ch = L.size['chest']
    _, mh = L.size['maw']
    _, lidh = L.size['lid']
    maw_c = -ch - mh / 2 + 0.55 * mh
    lid_c = maw_c - mh / 2 - lidh / 2 + 0.45 * mh
    hinge = (-cw / 2 + 3 * f, lid_c + lidh / 2 - 3 * f)

    L.add('hip', None, at=(0, 0), idle={'y': 0.25 * f, 'moveSpeed': 1.5})
    L.add('glow', 'fx', at=(0, maw_c), parent='hip', alpha=0.5, add=True, flash=False, scale=0.9,
          idle={'alpha': 0.25, 'alphaSpeed': 2.2, 'sx': 0.05, 'sy': 0.08, 'scaleSpeed': 2.2})
    L.add('chest', 'chest', at=(0, -ch / 2), parent='hip', idle={'sy': 0.01, 'sx': 0.006, 'scaleSpeed': 1.8})
    L.add('maw', 'maw', at=(0, maw_c), parent='hip', idle={'y': 0.12 * f, 'moveSpeed': 1.9, 'phase': 0.8})
    L.add('lid_hinge', None, at=hinge, parent='hip', rot=-0.1, idle={'rot': 0.03, 'rotSpeed': 1.5})
    L.add('lid', 'lid', at=(0, lid_c), parent='lid_hinge')
    L.add('tongue', 'tongue', at=(0, maw_c + 0.28 * mh), pivot=(0.12, 0.4), parent='hip', scale=0.8,
          idle={'rot': 0.07, 'rotSpeed': 2.0, 'sx': 0.04, 'sy': 0.06, 'scaleSpeed': 2.4})
    return L, L.finish(height=322, width=369, center=(0, -80), radius=(60, 66))
