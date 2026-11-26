import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import FX1, FX2, FX3, build, light_parts  # noqa: E402

PART_SCALE = 2
ID = 'seraphina-flamecaller'
PARTS = light_parts(
    staff=dict(box=(396, 148, 458, 326), main=0.3),
    wings=dict(box=(224, 414, 313, 488), main=0.3),
    burst=dict(box=(314, 414, 389, 488), soft=True, fill=True),
    nova=dict(box=FX3, soft=True),
)


def layout(Layout):
    return build(Layout, ID, 1.85, weapon='staff', weapon_grip=(0.5, 0.62), weapon_rot=0.0, weapon_scale=0.62, arm_in=16, torso_over=18, extras=[
        dict(img='wings', at=('torso', 0, -4), layer='back', scale=1.8,
             idle={'sx': 0.025, 'sy': 0.015, 'scaleSpeed': 1.4}),
        dict(img='nova', at=('feet', 0, -4), layer='back', add=True, alpha=0.6, scale=1.4,
             idle={'alpha': 0.2, 'alphaSpeed': 1.8, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.8}),
        dict(img='burst', at=('torso', 0, 0), layer='back', add=True, alpha=0.4, scale=1.1,
             idle={'rot': 0.1, 'rotSpeed': 0.9, 'alpha': 0.2, 'alphaSpeed': 2.0, 'sx': 0.05, 'scaleSpeed': 2.0}),
    ])
