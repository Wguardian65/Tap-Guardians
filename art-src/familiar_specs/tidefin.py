import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _creature import P, quad  # noqa: E402

ID = 'tidefin'
PARTS = {
    'head': P(830, 335, 190, 125),
    'body': P(815, 580, 200, 130),
    'tail': P(1320, 620, 215, 190, mirror=True),
    'wing': P(1310, 335, 100, 120),
}


def layout(Layout):
    return quad(Layout, ID, 0.4, legs=(None, None, None, None), lift=40, head_at=(0.38, -0.2), head_pivot=(0.3, 0.7),
                tail='tail', tail_at=(-0.42, -0.1), tail_pivot=(0.9, 0.2), extras=[
        dict(img='wing', on='body', at=(0.05, -0.5), pin=True, layer='back', pivot=(0.3, 0.9), scale=0.9, idle='flap'),
    ])
