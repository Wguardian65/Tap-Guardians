import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, quad  # noqa: E402

ID = 'wraithfang'
PARTS = {
    'head': P(746, 338, 130, 95),
    'mane': P(1268, 353, 135, 77, soft=True, fill=True, tol=30),
    'body': P(805, 575, 180, 105, mirror=True),
    'tail': P(1193, 585, 165, 88, soft=True, fill=True, tol=30),
    'leg_bl': P(878, 823, 58, 92),
    'leg_br': P(975, 823, 50, 92),
    'leg_fl': P(655, 823, 50, 92),
    'leg_fr': P(755, 823, 50, 92),
}


def layout(Layout):
    return quad(Layout, ID, 0.42, tail='tail', mane='mane', legs=('leg_bl', 'leg_fl', 'leg_br', 'leg_fr'), leg_overlap=0.3, leg_x=(-0.28, 0.3),
                head_at=(0.5, 0.0), tail_at=(-0.42, -0.2), tail_pivot=(0.95, 0.7), mane_at=(0.3, 0.0))
