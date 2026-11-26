import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import FX1, FX2, FX3, build, light_parts  # noqa: E402

PART_SCALE = 2
ID = 'darius-soul-knight'
PARTS = light_parts(
    sword=dict(box=(404, 148, 462, 336), main=0.3),
    wings=dict(box=(234, 414, 321, 488), main=0.3),
    souls=dict(box=(322, 414, 394, 488), soft=True),
    rift=dict(box=(397, 414, 466, 488), soft=True),
)
PARTS['torso'] = dict(box=(306, 148, 396, 216), main=0.3)


def layout(Layout):
    return build(Layout, ID, 1.85, weapon='sword', weapon_grip=(0.5, 0.7), weapon_rot=0.15, weapon_scale=0.62, arm_in=16, torso_over=18, extras=[
        dict(img='wings', at=('torso', 0, -4), layer='back', scale=1.7, alpha=0.9,
             idle={'sx': 0.025, 'sy': 0.015, 'scaleSpeed': 1.4, 'alpha': 0.1, 'alphaSpeed': 1.6}),
        dict(img='rift', at=('feet', 0, -2), layer='back', add=True, alpha=0.6, scale=1.4,
             idle={'alpha': 0.2, 'alphaSpeed': 1.8, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.8}),
        dict(img='souls', at=('torso', 0, -10), layer='back', add=True, alpha=0.5, scale=1.2,
             idle={'rot': 0.05, 'rotSpeed': 0.9, 'alpha': 0.2, 'alphaSpeed': 2.0, 'y': 3, 'moveSpeed': 1.3}),
    ])
