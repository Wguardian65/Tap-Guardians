import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, quad  # noqa: E402

ID = 'chainhorn'
PARTS = {
    'head': P(740, 310, 115, 120),
    'mane': P(977, 292, 115, 115),
    'horn_l': P(1194, 270, 100, 115),
    'horn_r': P(1425, 270, 105, 115),
    'tail': dict(P(1380, 520, 150, 185), seed=[(1340, 376)]),
    'body': P(850, 527, 195, 150),
    'leg_bl': P(1095, 568, 48, 125),
    'leg_fl': P(1193, 568, 48, 125),
    'leg_br': P(1288, 568, 48, 125),
    'leg_fr': P(1377, 568, 48, 125),
}
for _p in PARTS.values():
    _p['mirror'] = True


def layout(Layout):
    return quad(Layout, ID, 0.36, tail='tail', leg_overlap=0.3, head_at=(0.5, 0.15), tail_at=(-0.47, -0.2), tail_pivot=(0.88, 0.1),
                leg_x=(-0.3, 0.3), extras=[
        dict(img='mane', on='head', at=(-0.3, -0.05), layer='neck', pivot=(0.5, 0.5), idle='sway'),
        dict(img='horn_l', on='head', at=(-0.4, -0.4), layer='neck', scale=0.9, idle='ear'),
        dict(img='horn_r', on='head', at=(-0.18, -0.38), layer='neck', scale=0.9, idle='ear'),
    ])
