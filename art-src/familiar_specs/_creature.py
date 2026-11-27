"""Rig builder for the painted familiars (quadrupeds, birds, dragons) cut from the Tap Guardians familiar sheets.

Each sheet shows the assembled familiar on the left and its detachable parts on the right. A spec lists the parts to cut
(PARTS, each found by a seed point: P()) and where each one sits in the assembled picture (PLACE: centre x, centre y
and scale in sheet pixels). The builder hangs them in draw order around the feet (the bottom centre of the assembled art)
and gives every part a gentle idle motion.
"""

SWAYS = {
    'sway': {'rot': 0.025, 'rotSpeed': 1.1, 'sx': 0.008, 'scaleSpeed': 1.4},
    'flap': {'rot': 0.035, 'rotSpeed': 1.5, 'sy': 0.015, 'scaleSpeed': 1.5},
    'breathe': {'sy': 0.008, 'scaleSpeed': 1.4},
    'nod': {'rot': 0.012, 'rotSpeed': 1.2, 'y': 0.6, 'moveSpeed': 1.4},
    'leg': {'rot': 0.006, 'rotSpeed': 1.4},
    'ear': {'rot': 0.02, 'rotSpeed': 1.6},
    'glow': {'alpha': 0.2, 'alphaSpeed': 1.7, 'sx': 0.04, 'sy': 0.04, 'scaleSpeed': 1.7},
    'hover': {'rot': 0.04, 'rotSpeed': 0.9, 'y': 3, 'moveSpeed': 1.2},
}


def P(sx, sy, rx=120, ry=120, page=None, tol=24, **opts):
    """A part found by a seed point inside it; the box only has to be generous and clean at its edges."""
    d = dict(box=(sx - rx, sy - ry, sx + rx, sy + ry), seed=[(sx, sy)], tol=tol, glue=1, holes=None)
    if page:
        d['page'] = page
    d.update(opts)
    return d


def put(L, name, img, cx, cy, pivot=(0.5, 0.5), idle=None, scale=1.0, **kw):
    """Places part `img` with its centre at (cx, cy) (sheet pixels, feet at the origin, up is negative)."""
    if kw.pop('add', False):
        kw['add'] = True
        kw['flash'] = False
    return L.add(name, img, at=(cx, cy), pivot=pivot, scale=scale, idle=dict(SWAYS[idle]) if isinstance(idle, str) else idle, **kw)


def quad(Layout, cid, unit, body='body', head='head', legs=('leg_bl', 'leg_fl', 'leg_br', 'leg_fr'), tail=None, mane=None,
         leg_overlap=0.3, leg_x=(-0.28, 0.28), far_dx=0.08, leg_scale=1.0, head_at=(0.42, -0.3), head_pivot=(0.5, 0.9),
         tail_at=(-0.5, 0.0), tail_pivot=(0.85, 0.7), mane_at=(0.36, 0.1), lift=0, extras=()):
    """A standing four-legged rig. legs = (back near, front near, back far, front far); any may be None.

    Extras: dict(img, on='body'|'head'|'feet', at=(fx, fy) as fractions of that part's size from its centre, layer='back'|'front',
    pivot, idle, scale, add, alpha, rot, flip)."""
    L = Layout(cid, unit=unit)
    S = L.size
    bw, bh = S[body]
    ref = next((l for l in legs if l), None)
    lw, lh = S[ref] if ref else (0, 0)
    lh *= leg_scale
    bot = -lh * (1 - leg_overlap) - lift
    by = bot - bh / 2
    top = by - bh / 2
    hw, hh = S[head]
    hc = (bw * head_at[0], top + hh * head_at[1])
    frames = {'body': (0, by, bw, bh), 'head': (hc[0], hc[1], hw, hh), 'feet': (0, 0, bw, lh)}
    body_idle = 'hover' if lift else 'breathe'

    def ext(layer):
        for e in extras:
            if e.get('layer', 'back') != layer:
                continue
            fx, fy, w, h = frames[e.get('on', 'body')]
            kw = {k: e[k] for k in ('add', 'alpha', 'rot', 'flip', 'behind', 'scale') if k in e}
            pv = e.get('pivot', (0.5, 0.5))
            cx, cy = fx + e['at'][0] * w, fy + e['at'][1] * h
            if e.get('pin'):
                iw, ih = S[e['img']]
                sc = e.get('scale', 1.0)
                cx += (0.5 - pv[0]) * iw * sc
                cy += (0.5 - pv[1]) * ih * sc
            put(L, e.get('name', e['img']), e['img'], cx, cy, pivot=pv, idle=e.get('idle'), **kw)

    ext('back')
    if tail:
        tw, th = S[tail]
        put(L, 'tail', tail, bw * tail_at[0] + (0.5 - tail_pivot[0]) * tw, by + bh * tail_at[1] + (0.5 - tail_pivot[1]) * th, pivot=tail_pivot, idle='sway')
    bn, fn, bf, ff = legs
    for name, x in ((bf, leg_x[0] + far_dx), (ff, leg_x[1] + far_dx)):
        if name:
            put(L, name, name, x * bw, -S[name][1] / 2 * leg_scale, pivot=(0.5, 0.1), idle='leg', scale=leg_scale)
    ext('mid')
    put(L, 'body', body, 0, by, pivot=(0.5, 0.9), idle=body_idle)
    for name, x in ((bn, leg_x[0]), (fn, leg_x[1])):
        if name:
            put(L, name, name, x * bw, -S[name][1] / 2 * leg_scale, pivot=(0.5, 0.1), idle='leg', scale=leg_scale)
    if mane:
        put(L, 'mane', mane, bw * mane_at[0], top + S[mane][1] * mane_at[1], idle='breathe')
    ext('neck')
    put(L, 'head', head, hc[0], hc[1], pivot=head_pivot, idle='nod')
    ext('front')
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
