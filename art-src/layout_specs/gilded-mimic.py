from layout_core import Layout, layout


def mimic_rig(monster, unit, f, glow_at, glow_scale, lower=0.7, interlock=0.6, lid_cover=0.9, hinge_in=3,
              tongue_at=(2, 8), tongue_pivot=(0.12, 0.4), tongue_scale=0.7, lid_tilt=-0.1):
    """Treasure-chest mimic: chest, lower teeth, a hinged lid with the upper teeth, and a tongue. `f` is the
    ratio of this sheet's pixels to the sizes the idle motion was authored for."""
    L = Layout(monster, unit=unit)
    cw, ch = L.size['chest']
    _, lh = L.size['teeth_lower']
    _, uh = L.size['teeth_upper']
    _, lidh = L.size['lid']
    lower_c = -ch - lh / 2 + lower * lh
    upper_c = lower_c - lh / 2 + interlock * lh - uh / 2
    lid_c = upper_c - uh / 2 - lidh / 2 + lid_cover * uh
    hinge = (-cw / 2 + hinge_in * f, lid_c + lidh / 2 - 3 * f)

    L.add('hip', None, at=(0, 0), idle={'y': 0.25 * f, 'moveSpeed': 1.5})
    L.add('glow', 'fx', at=(glow_at[0] * f, lower_c + glow_at[1] * f), parent='hip', alpha=0.5, add=True, flash=False, scale=glow_scale,
          idle={'alpha': 0.25, 'alphaSpeed': 2.2, 'sx': 0.05, 'sy': 0.08, 'scaleSpeed': 2.2})
    L.add('chest', 'chest', at=(0, -ch / 2), parent='hip', idle={'sy': 0.01, 'sx': 0.006, 'scaleSpeed': 1.8})
    L.add('teeth_lower', 'teeth_lower', at=(0, lower_c), parent='hip', idle={'y': 0.12 * f, 'moveSpeed': 1.9, 'phase': 0.8})
    L.add('lid_hinge', None, at=hinge, parent='hip', rot=lid_tilt, idle={'rot': 0.03, 'rotSpeed': 1.5})
    L.add('lid', 'lid', at=(0, lid_c), pivot=(0.5, 0.5), parent='lid_hinge')
    L.add('teeth_upper', 'teeth_upper', at=(0, upper_c), parent='lid_hinge', idle={'y': 0.1 * f, 'moveSpeed': 1.9})
    L.add('tongue', 'tongue', at=(tongue_at[0] * f, lower_c + tongue_at[1] * f), pivot=tongue_pivot, parent='hip', scale=tongue_scale,
          idle={'rot': 0.07, 'rotSpeed': 2.0, 'sx': 0.04, 'sy': 0.06, 'scaleSpeed': 2.4})
    return L


@layout
def gilded_mimic():
    L = mimic_rig('gilded-mimic', unit=1.5, f=3.9, glow_at=(0, -4), glow_scale=0.8)
    return L, L.finish(height=291, width=364, center=(0, -80), radius=(60, 60))
