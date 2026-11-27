import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, quad  # noqa: E402

ID = 'voidling'
PARTS = {
    'head': P(812, 332, 150, 120),
    'body': P(1000, 492, 100, 115),
    'mane': P(1338, 430, 120, 90),
    'tail': P(1355, 650, 175, 172),
    'leg1': P(671, 650, 52, 95),
    'leg2': P(767, 650, 42, 95),
    'leg3': P(870, 645, 55, 100),
    'leg4': P(1007, 650, 45, 95),
    'leg5': P(1123, 650, 55, 95),
}


def layout(Layout):
    return quad(Layout, ID, 0.42, tail='tail', mane='mane', legs=('leg1', 'leg3', 'leg2', 'leg5'), leg_overlap=0.25, leg_x=(-0.3, 0.28),
                head_at=(0.22, 0.05), tail_at=(-0.4, -0.1), tail_pivot=(0.8, 0.6), mane_at=(0.15, -0.05))
