import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, put  # noqa: E402

ID = 'shadefeather'
PARTS = {
    'head': P(871, 296, 115, 68, tol=20),
    'body': P(790, 511, 130, 111, tol=20, mirror=True),
    'wing_l': P(1052, 543, 115, 135, tol=20),
    'wing_r': P(1290, 542, 105, 130, tol=20),
    'tail': P(761, 803, 120, 110, tol=20),
    'leg_a': P(952, 797, 65, 95, tol=20),
    'leg_b': P(1086, 795, 70, 95, tol=20),
}


def layout(Layout):
    L = Layout(ID, unit=0.42)
    S = L.size
    bw, bh = S['body']
    lh = S['leg_a'][1]
    hw, hh = S['head']
    leg_h = lh * 0.55
    bot = -leg_h
    by = bot - bh / 2
    top = by - bh / 2
    put(L, 'leg_b', 'leg_b', bw * 0.05, -lh * 0.5 * 0.7, pivot=(0.5, 0.1), idle='leg', scale=0.7)
    put(L, 'wing_r', 'wing_r', bw * 0.0, top + bh * 0.3, pivot=(0.15, 0.1), idle='flap', behind=True, scale=0.8)
    put(L, 'tail', 'tail', -bw * 0.38, by + bh * 0.4, pivot=(0.85, 0.1), idle='sway', scale=0.7, behind=True)
    put(L, 'leg_a', 'leg_a', -bw * 0.12, -lh * 0.5 * 0.7, pivot=(0.5, 0.1), idle='leg', scale=0.7)
    put(L, 'body', 'body', 0, by, idle='breathe')
    put(L, 'wing_l', 'wing_l', bw * 0.0, top + bh * 0.3, pivot=(0.25, 0.1), idle='flap', scale=0.8)
    put(L, 'head', 'head', bw * 0.2, top - hh * 0.05, pivot=(0.35, 0.9), idle='nod')
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
