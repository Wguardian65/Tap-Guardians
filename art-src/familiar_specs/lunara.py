import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, put  # noqa: E402

ID = 'lunara'
PARTS = {
    'head': P(768, 265, 125, 100),
    'body': P(787, 535, 140, 115),
    'wing_l': P(1025, 543, 125, 112, tol=30),
    'wing_r': P(1275, 543, 125, 112, tol=30),
    'tail': P(1105, 832, 115, 108, soft=True, fill=True, tol=30),
    'charm': P(1295, 250, 105, 85, soft=True, fill=True, tol=30),
}


def layout(Layout):
    L = Layout(ID, unit=0.4)
    S = L.size
    bw, bh = S['body']
    hw, hh = S['head']
    by = -bh / 2
    top = -bh
    put(L, 'wing_l', 'wing_l', -bw * 0.3, by - bh * 0.3, pivot=(0.85, 0.85), idle='flap', behind=True, scale=1.0)
    put(L, 'wing_r', 'wing_r', bw * 0.3, by - bh * 0.3, pivot=(0.15, 0.85), idle='flap', behind=True, scale=1.0)
    put(L, 'tail', 'tail', -bw * 0.45, by + bh * 0.2, pivot=(0.8, 0.2), idle='sway', scale=0.7, behind=True)
    put(L, 'body', 'body', 0, by, idle='breathe')
    put(L, 'head', 'head', bw * 0.04, top - hh * 0.05, pivot=(0.5, 0.9), idle='nod', scale=0.9)
    put(L, 'charm', 'charm', bw * 0.5, top - hh * 0.2, idle='hover', add=True, alpha=0.95, scale=0.55)
    return L, L.finish(height=0, width=0, center=(0, 0), radius=(0, 0))
