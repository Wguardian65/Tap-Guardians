import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, put  # noqa: E402

ID = 'cinderwing'
PARTS = {
    'head': P(952, 238, 100, 66),
    'body': P(1108, 487, 105, 102),
    'wing_r': P(850, 420, 140, 128, tol=30, clear=[(745, 521, 915, 565)]),
    'wing_l': P(1275, 420, 130, 128, tol=30, clear=[(1200, 521, 1375, 565)]),
    'tail': dict(P(1230, 722, 165, 125, tol=30, clear=[(1195, 745, 1345, 785)]), seed=[(1259, 670), (1150, 720), (1330, 625)]),
    'leg_a': P(830, 695, 55, 85),
    'leg_b': P(937, 695, 65, 85),
}


def layout(Layout):
    L = Layout(ID, unit=0.4)
    S = L.size
    bw, bh = S['body']
    hw, hh = S['head']
    lh = S['leg_a'][1]
    lift = 45
    by = -lift - lh * 0.35 - bh / 2
    top = by - bh / 2
    put(L, 'wing_r', 'wing_r', -bw * 0.1, top + bh * 0.35, pivot=(0.9, 0.9), idle='flap', behind=True, scale=0.95)
    put(L, 'tail', 'tail', -bw * 0.25, by + bh * 0.3, pivot=(0.95, 0.1), idle='sway', scale=0.8, behind=True)
    put(L, 'leg_b', 'leg_b', bw * 0.0, by + bh * 0.4, pivot=(0.5, 0.1), idle='leg', scale=0.8)
    put(L, 'body', 'body', 0, by, idle='breathe')
    put(L, 'leg_a', 'leg_a', -bw * 0.15, by + bh * 0.4, pivot=(0.5, 0.1), idle='leg', scale=0.8)
    put(L, 'wing_l', 'wing_l', bw * 0.12, top + bh * 0.35, pivot=(0.1, 0.9), idle='flap', scale=0.95)
    put(L, 'head', 'head', bw * 0.1, top - hh * 0.05, pivot=(0.4, 0.9), idle='nod')
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
