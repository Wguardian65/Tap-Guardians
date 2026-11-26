import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import build, dark_parts  # noqa: E402

PART_SCALE = 2
ID = 'sylvara-thornwarden'
PARTS = dark_parts(
    'a',
    wings=dict(box=(94, 418, 194, 487), main=0.3, tol=26),
    leafring=dict(box=(276, 420, 340, 488), soft=True),
    lantern=dict(box=(342, 420, 406, 487), soft=True, fill=True),
    leaves=dict(box=(408, 420, 472, 487), soft=True),
)
PARTS['staff'] = PARTS.pop('weapon_src')


def layout(Layout):
    return build(Layout, ID, 1.4, weapon='staff', weapon_grip=(0.5, 0.62), weapon_rot=0.0, weapon_scale=0.7, arm_in=16, torso_over=18, extras=[
        dict(img='lantern', at=('torso', 0, -8), layer='back', add=True, alpha=0.5, scale=1.5,
             idle={'alpha': 0.2, 'alphaSpeed': 1.6, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.6}),
        dict(img='wings', at=('torso', 0, -2), layer='back', scale=1.5,
             idle={'sx': 0.025, 'sy': 0.015, 'scaleSpeed': 1.4}),
        dict(img='leafring', at=('torso', 0, 6), layer='front', add=True, alpha=0.6, scale=1.3,
             idle={'rot': 0.06, 'rotSpeed': 0.7, 'alpha': 0.2, 'alphaSpeed': 1.7}),
        dict(img='leaves', at=('torso', 0, -10), layer='front', add=True, alpha=0.6, scale=1.1,
             idle={'y': 3, 'moveSpeed': 1.0, 'alpha': 0.2, 'alphaSpeed': 1.5}),
    ])
