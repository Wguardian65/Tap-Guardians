import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, quad  # noqa: E402

ID = 'shardwing'
PARTS = {
    'head': P(1194, 355, 100, 95),
    'wing': P(900, 565, 215, 155),
    'body': P(225, 615, 200, 105),
    'leg_bl': P(112, 800, 60, 90),
    'leg_fl': P(264, 800, 60, 90),
    'leg_br': P(394, 800, 75, 90),
    'leg_fr': P(546, 800, 65, 90),
}


def layout(Layout):
    return quad(Layout, ID, 0.4, leg_overlap=0.3, head_at=(0.5, 0.15), leg_x=(-0.27, 0.25), legs=('leg_br', 'leg_fl', 'leg_bl', 'leg_fr'),
                extras=[
        dict(img='wing', name='wing_far', on='body', at=(0.08, -0.38), pin=True, layer='back', pivot=(0.8, 0.85), scale=0.85, idle='flap', alpha=0.85),
        dict(img='wing', name='wing_near', on='body', at=(0.12, -0.35), pin=True, layer='front', pivot=(0.8, 0.85), idle='flap'),
    ])
