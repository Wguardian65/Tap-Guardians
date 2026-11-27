import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, quad  # noqa: E402

ID = 'stormclaw'
PARTS = {
    'head': P(1016, 295, 90, 92),
    'body': P(845, 525, 215, 160),
    'leg_bl': P(1137, 545, 68, 150),
    'leg_br': P(1283, 545, 62, 150),
    'leg_fl': P(1445, 545, 80, 150),
    'tail': P(417, 750, 125, 110),
}


def layout(Layout):
    return quad(Layout, ID, 0.36, tail='tail', legs=('leg_bl', 'leg_fl', 'leg_br', 'leg_bl'), leg_overlap=0.35, leg_scale=0.75, head_at=(0.45, 0.1),
                tail_at=(-0.45, 0.0), tail_pivot=(0.92, 0.55), leg_x=(-0.3, 0.28), far_dx=0.1)
