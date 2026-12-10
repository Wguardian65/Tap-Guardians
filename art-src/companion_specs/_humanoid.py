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


# The 'Tap Guardians characters' sheets are 1055 px wide pages: a banner on top, then one labelled row of body parts
# and a row or two of extras. Boxes in the specs are written as read off a view that starts 250 px right of and 56 px
# below the sheet origin, which is where the page content starts.
OX, OY = 250, 56


def B(x0, y0, x1, y1, **opts):
    """A part box in view coordinates, converted to sheet pixels."""
    opts.setdefault('main', 0.3)
    return dict(box=(x0 + OX, y0 + OY, x1 + OX, y1 + OY), **opts)


def FX(x0, y0, x1, y1, fill=True, **opts):
    """A glow or light effect: alpha follows the difference from the page."""
    return B(x0, y0, x1, y1, soft=True, fill=fill, main=0, **opts)


def sway(img, at, pivot=(0.5, 0.08), scale=1.0, layer='back', rot=0.012, **kw):
    return dict(img=img, at=at, pivot=pivot, layer=layer, scale=scale,
                idle={'rot': rot, 'rotSpeed': 1.3, 'sx': 0.01, 'scaleSpeed': 1.5}, **kw)


def glow(img, at, scale=1.0, alpha=0.6, layer='back', speed=1.7, **kw):
    return dict(img=img, at=at, layer=layer, add=True, alpha=alpha, scale=scale,
                idle={'alpha': 0.2, 'alphaSpeed': speed, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': speed}, **kw)


def hover(img, at, scale=1.0, layer='front', add=False, alpha=None, **kw):
    e = dict(img=img, at=at, layer=layer, scale=scale, idle={'rot': 0.04, 'rotSpeed': 0.9, 'y': 3, 'moveSpeed': 1.2}, **kw)
    if add:
        e['add'] = True
    if alpha is not None:
        e['alpha'] = alpha
    return e
