import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, quad  # noqa: E402

ID = 'bloomspirit'
PARTS = {
    'head': P(1082, 268, 130, 135),
    'body': P(775, 300, 190, 110),
    'antler_l': P(1218, 165, 100, 85),
    'antler_r': P(1422, 165, 100, 85),
    'leg_bl': P(617, 525, 70, 125),
    'leg_br': P(742, 525, 70, 125),
    'leg_fl': P(866, 525, 70, 125),
    'leg_fr': P(981, 525, 70, 125),
    'wing_l': P(1175, 500, 150, 115),
    'wing_r': P(1415, 500, 120, 115),
    'tuft': P(683, 732, 125, 100),
    'tail': P(230, 855, 190, 165),
}


def layout(Layout):
    return quad(Layout, ID, 0.36, tail='tail', mane='tuft', leg_overlap=0.25, mane_at=(0.34, 0.15), head_at=(0.45, -0.1),
                tail_at=(-0.55, -0.05), extras=[
        dict(img='wing_l', on='body', at=(-0.15, -0.55), layer='back', pivot=(0.8, 0.9), idle='flap'),
        dict(img='wing_r', on='body', at=(0.05, -0.55), layer='back', pivot=(0.2, 0.9), idle='flap'),
        dict(img='antler_l', on='head', at=(-0.12, -0.62), layer='front', pivot=(0.5, 0.9), idle='ear'),
        dict(img='antler_r', on='head', at=(0.2, -0.62), layer='front', pivot=(0.5, 0.9), idle='ear'),
    ])
