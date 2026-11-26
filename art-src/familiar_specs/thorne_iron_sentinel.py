import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import FX1, FX2, FX3, build, light_parts  # noqa: E402

PART_SCALE = 2
ID = 'thorne-iron-sentinel'
PARTS = light_parts(
    hammer=dict(box=(396, 148, 466, 240), main=0.3),
    shield=dict(box=(396, 268, 468, 358), main=0.3),
    tabard=dict(box=FX1, main=0.3),
    stance=dict(box=FX2, soft=True),
    wall=dict(box=FX3, soft=True, fill=True),
)


def layout(Layout):
    return build(Layout, ID, 1.85, weapon='hammer', weapon_grip=(0.5, 0.8), weapon_rot=0.25, weapon_scale=0.85, arm_in=16, torso_over=18,
                 second_weapon=('shield', (0.5, 0.3), 0.75, 0.0), extras=[
        dict(img='wall', at=('torso', 0, -10), layer='back', add=True, alpha=0.45, scale=1.4,
             idle={'alpha': 0.15, 'alphaSpeed': 1.6, 'sx': 0.04, 'sy': 0.04, 'scaleSpeed': 1.6}),
        dict(img='stance', at=('feet', 0, -2), layer='back', add=True, alpha=0.6, scale=1.15,
             idle={'alpha': 0.2, 'alphaSpeed': 1.8, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.8}),
        dict(img='tabard', at=('legs', 0, -14), pivot=(0.5, 0.05), layer='mid', scale=0.9,
             idle={'rot': 0.015, 'rotSpeed': 1.3, 'sy': 0.01, 'scaleSpeed': 1.4}),
    ])
