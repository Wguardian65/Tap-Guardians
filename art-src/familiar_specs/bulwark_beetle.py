import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, quad  # noqa: E402

ID = 'bulwark-beetle'
PARTS = {
    'head': P(825, 380, 125, 92, mirror=True),
    'shell': P(1185, 385, 215, 125, clear=[(1130, 466, 1300, 530)]),
    'body': P(877, 616, 190, 76, clear=[(775, 692, 985, 740)]),
    'leg_bl': P(1145, 845, 82, 80),
    'leg_fl': P(762, 845, 72, 80),
    'leg_br': P(1309, 845, 65, 80),
    'leg_fr': P(956, 845, 75, 80),
}


def layout(Layout):
    return quad(Layout, ID, 0.34, leg_overlap=0.55, leg_x=(-0.3, 0.3), far_dx=0.14, head_at=(0.55, 0.55), head_pivot=(0.35, 0.5), extras=[
        dict(img='shell', on='body', at=(0.0, -0.4), layer='neck', pivot=(0.5, 0.9), idle='breathe'),
    ])
