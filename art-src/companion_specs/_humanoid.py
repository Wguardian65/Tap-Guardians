"""Shared rest-pose rig for the painted companions that come from the modular-parts template sheets.

A humanoid stacks legs, torso and head, hangs both arms from the shoulders and puts the weapon in the right arm's
hand. Everything else (wings, capes, effects) is listed as extras and placed against named anchors:

  feet, legs, torso, head, shoulder_l, shoulder_r, hand_l, hand_r      (design pixels, y up is negative)

An extra is a dict: img, at=(anchor, dx, dy), and optional pivot, scale, behind, add, alpha, rot, flip, idle, parent, name.
"""

SWAY = {'rot': 0.012, 'rotSpeed': 1.5}


def build(Layout, cid, unit, extras=(), weapon='weapon', weapon_grip=(0.5, 0.8), weapon_scale=1.0, weapon_rot=0.0,
          leg_gap=0.34, torso_over=14, head_over=10, arm_in=6, hand_dy=0.0, arm_scale=1.0, legs_scale=1.0, torso_scale=1.0,
          head_scale=1.0, arm_pivot_y=0.1, head_dx=0.0, weapon_hand=(0.0, 0.0), second_weapon=None, arm_x=0.0):
    L = Layout(cid, unit=unit)
    size = L.size
    lw, lh = size['leg_l']
    lh *= legs_scale
    tw, th = size['torso']
    tw, th = tw * torso_scale, th * torso_scale
    hw, hh = size['head']
    hw, hh = hw * head_scale, hh * head_scale
    aw, ah = size['arm_l']
    ah *= arm_scale
    aw *= arm_scale
    a = {}
    a['feet'] = (0, 0)
    leg_c = -lh / 2
    leg_x = lw * leg_gap
    torso_bottom = -lh + torso_over
    torso_c = torso_bottom - th / 2
    torso_top = torso_bottom - th
    head_c = torso_top + head_over - hh / 2
    a['legs'] = (0, leg_c)
    a['torso'] = (0, torso_c)
    a['head'] = (head_dx, head_c)
    sy = torso_top + 0.18 * th
    sx = tw / 2 - arm_in + arm_x
    a['shoulder_l'] = (-sx, sy)
    a['shoulder_r'] = (sx, sy)
    a['hand_l'] = (-sx, sy + ah * (1 - arm_pivot_y) + hand_dy)
    a['hand_r'] = (sx, sy + ah * (1 - arm_pivot_y) + hand_dy)

    def pos(spec):
        anchor, dx, dy = spec
        return (a[anchor][0] + dx, a[anchor][1] + dy)

    def put(e):
        kw = {}
        for k in ('pivot', 'scale', 'behind', 'add', 'alpha', 'rot', 'flip', 'idle', 'parent', 'flash'):
            if k in e:
                kw[k] = e[k]
        if e.get('add') and 'flash' not in kw:
            kw['flash'] = False
        L.add(e.get('name', e['img']), e['img'], at=pos(e['at']), **kw)

    for e in extras:
        if e.get('behind_all'):
            put(dict(e, behind=False))
    for e in extras:
        if e.get('layer') == 'back' and not e.get('behind_all'):
            put(e)
    L.add('leg_l', 'leg_l', at=(-leg_x, leg_c), pivot=(0.5, 0.05), scale=legs_scale, idle={'rot': 0.008, 'rotSpeed': 1.4})
    L.add('leg_r', 'leg_r', at=(leg_x, leg_c), pivot=(0.5, 0.05), scale=legs_scale, idle={'rot': 0.008, 'rotSpeed': 1.4, 'phase': 3.1})
    for e in extras:
        if e.get('layer') == 'mid':
            put(e)
    L.add('torso', 'torso', at=a['torso'], pivot=(0.5, 0.92), scale=torso_scale, idle={'sy': 0.006, 'scaleSpeed': 1.5})
    for e in extras:
        if e.get('layer') == 'torso':
            put(dict(e, parent='torso'))
    arm_l = ('arm_l', (-sx, sy + ah * (0.5 - arm_pivot_y)))
    L.add('arm_l', 'arm_l', at=(-sx, sy + ah * (0.5 - arm_pivot_y)), pivot=(0.5, arm_pivot_y), parent='torso', scale=arm_scale,
          idle=dict(SWAY, phase=2.0))
    for e in extras:
        if e.get('layer') == 'arm_l':
            put(dict(e, parent='arm_l'))
    L.add('arm_r', 'arm_r', at=(sx, sy + ah * (0.5 - arm_pivot_y)), pivot=(0.5, arm_pivot_y), parent='torso', scale=arm_scale,
          idle=dict(SWAY, phase=1.0))
    wsize = size[weapon]
    gx, gy = weapon_grip
    hx, hy = a['hand_r'][0] + weapon_hand[0], a['hand_r'][1] + weapon_hand[1]
    L.add('weapon', weapon, at=(hx - (gx - 0.5) * wsize[0] * weapon_scale, hy - (gy - 0.5) * wsize[1] * weapon_scale),
          pivot=weapon_grip, parent='arm_r', rot=weapon_rot, scale=weapon_scale)
    if second_weapon:
        img, grip, sc, rot = second_weapon
        w2 = size[img]
        hx2, hy2 = a['hand_l']
        L.add('weapon2', img, at=(hx2 - (grip[0] - 0.5) * w2[0] * sc, hy2 - (grip[1] - 0.5) * w2[1] * sc), pivot=grip, parent='arm_l',
              rot=rot, scale=sc)
    L.add('head', 'head', at=a['head'], pivot=(0.5, 0.95), parent='torso', scale=head_scale,
          idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.8, 'moveSpeed': 1.5, 'phase': 0.5})
    for e in extras:
        if e.get('layer') == 'front':
            put(e)
    for e in extras:
        if e.get('layer') == 'head':
            put(dict(e, parent='head'))
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))


def light_parts(**extra):
    """Part boxes for the cream 'Modular Parts (Animation)' template sheets (483 px wide panels)."""
    base = {
        'head': dict(box=(224, 146, 306, 214), main=0.3),
        'torso': dict(box=(306, 148, 394, 216), main=0.3),
        'arm_l': dict(box=(228, 222, 302, 283), main=0.3),
        'arm_r': dict(box=(310, 222, 386, 283), main=0.3),
        'leg_l': dict(box=(234, 296, 298, 366), main=0.3),
        'leg_r': dict(box=(310, 296, 382, 366), main=0.3),
    }
    base.update(extra)
    return base


FX1 = (226, 414, 303, 488)
FX2 = (303, 414, 389, 488)
FX3 = (389, 414, 466, 488)


def dark_parts(layout, **extra):
    """Part boxes for the dark 'Modular Sprite Parts (for Animation)' strip sheets. Layout 'a' has the strip lower
    on the page than layout 'b'."""
    dy = 0
    tol = 26
    def box(x0, y0, x1, y1):
        return dict(box=(x0, y0 + dy, x1, y1 + dy), main=0.3, tol=tol)
    base = {
        'head': box(18, 316, 90, 392),
        'torso': box(94, 316, 180, 392),
        'arm_l': box(186, 318, 238, 392),
        'arm_r': box(244, 318, 296, 392),
        'leg_l': box(302, 316, 350, 392),
        'leg_r': box(356, 316, 398, 392),
        'weapon_src': box(404, 308, 470, 392),
    }
    if layout == 'b':
        base = {
            'head': box(18, 270, 90, 370),
            'torso': box(94, 288, 180, 370),
            'arm_l': box(186, 290, 238, 370),
            'arm_r': box(244, 290, 296, 370),
            'leg_l': box(302, 290, 350, 370),
            'leg_r': box(356, 290, 398, 370),
            'weapon_src': box(404, 276, 468, 370),
        }
    base.update(extra)
    return base
