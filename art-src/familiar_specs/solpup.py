import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, put  # noqa: E402

ID = 'solpup'
HERO = (20, 150, 700, 820)
PARTS = {
    'head': P(835, 268, 135, 100),
    'mane': P(852, 455, 150, 88),
    'body': P(850, 672, 150, 85),
    'halo': P(1195, 446, 185, 140, soft=True, fill=False, tol=40, clear=[(1137, 285, 1252, 335), (1137, 534, 1252, 570)]),
    'tail': P(1207, 625, 160, 110),
    'leg_fl': P(730, 862, 40, 68),
    'leg_fr': P(830, 862, 40, 68),
    'leg_bl': P(981, 862, 55, 68),
    'leg_br': P(1087, 862, 55, 68),
}

for _n in ('body', 'tail'):
    PARTS[_n]['mirror'] = True


def layout(Layout):
    L = Layout(ID, unit=0.62)
    S = L.size
    bw, bh = S['body']
    lh = S['leg_fl'][1]
    bot = -lh * 0.72
    by = bot - bh / 2
    top = by - bh / 2
    legs = [('leg_bl', -0.27, 'leg'), ('leg_fl', 0.27, 'leg')]
    put(L, 'halo', 'halo', bw * 0.30, top - S['halo'][1] * 0.2, idle='glow', add=True, alpha=0.9, behind=True)
    put(L, 'tail', 'tail', -bw / 2 - S['tail'][0] * 0.25, by - bh * 0.15, pivot=(0.85, 0.7), idle='sway')
    put(L, 'leg_br', 'leg_br', -0.2 * bw, -lh / 2, pivot=(0.5, 0.1), idle='leg')
    put(L, 'leg_fr', 'leg_fr', 0.34 * bw, -lh / 2, pivot=(0.5, 0.1), idle='leg')
    put(L, 'body', 'body', 0, by, pivot=(0.5, 0.9), idle='breathe')
    put(L, 'leg_bl', 'leg_bl', -0.3 * bw, -lh / 2, pivot=(0.5, 0.1), idle='leg')
    put(L, 'leg_fl', 'leg_fl', 0.24 * bw, -lh / 2, pivot=(0.5, 0.1), idle='leg')
    put(L, 'mane', 'mane', bw * 0.36, top + S['mane'][1] * 0.1, idle='breathe')
    hw, hh = S['head']
    put(L, 'head', 'head', bw * 0.42, top - hh * 0.28, pivot=(0.5, 0.9), idle='nod')
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
