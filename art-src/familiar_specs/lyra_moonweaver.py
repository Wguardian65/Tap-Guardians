import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import FX1, FX2, FX3, build, light_parts  # noqa: E402

PART_SCALE = 2
ID = 'lyra-moonweaver'
PARTS = light_parts(
    staff=dict(box=(398, 150, 463, 338), main=0.3),
    moon=dict(box=FX2, soft=True, fill=True),
    threads=dict(box=FX3, soft=True),
)


def layout(Layout):
    return build(Layout, ID, 1.85, weapon='staff', weapon_grip=(0.5, 0.62), weapon_rot=0.0, weapon_scale=0.62, arm_in=16, torso_over=18, extras=[
        dict(img='moon', at=('torso', 0, -10), layer='back', add=True, alpha=0.35, scale=1.4,
             idle={'alpha': 0.2, 'alphaSpeed': 1.6, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.6}),
        dict(img='threads', at=('torso', 0, 0), layer='back', add=True, alpha=0.5, scale=1.3,
             idle={'rot': 0.05, 'rotSpeed': 0.8, 'alpha': 0.2, 'alphaSpeed': 1.9, 'sx': 0.04, 'scaleSpeed': 1.5}),
    ])
