import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import build, dark_parts  # noqa: E402

PART_SCALE = 2
ID = 'nerith-tidecaller'
PARTS = dark_parts(
    'a',
    wings=dict(box=(94, 418, 206, 487), main=0.3, tol=26),
    pendant=dict(box=(208, 418, 268, 487), main=0.3, tol=26),
    bubbles=dict(box=(276, 420, 336, 488), soft=True),
    ring=dict(box=(334, 424, 410, 486), soft=True),
    wave=dict(box=(408, 420, 472, 487), soft=True),
)
PARTS['trident'] = PARTS.pop('weapon_src')


def layout(Layout):
    return build(Layout, ID, 1.5, weapon='trident', weapon_grip=(0.5, 0.62), weapon_rot=0.0, weapon_scale=0.75, arm_in=16, torso_over=18, extras=[
        dict(img='wings', at=('torso', 0, -2), layer='back', scale=1.4,
             idle={'sx': 0.025, 'sy': 0.015, 'scaleSpeed': 1.4}),
        dict(img='ring', at=('feet', 0, -2), layer='back', add=True, alpha=0.7, scale=1.2,
             idle={'rot': 0.04, 'rotSpeed': 0.8, 'alpha': 0.2, 'alphaSpeed': 1.8, 'sx': 0.04, 'scaleSpeed': 1.8}),
        dict(img='wave', at=('feet', 40, -14), layer='back', add=True, alpha=0.6, scale=1.0,
             idle={'alpha': 0.2, 'alphaSpeed': 1.9, 'sy': 0.06, 'scaleSpeed': 1.9}),
        dict(img='pendant', at=('torso', 0, 4), layer='front', scale=0.4,
             idle={'y': 0.8, 'moveSpeed': 1.5}),
        dict(img='bubbles', at=('torso', 0, -10), layer='front', add=True, alpha=0.6, scale=1.0,
             idle={'y': 4, 'moveSpeed': 1.0, 'alpha': 0.2, 'alphaSpeed': 1.5}),
    ])
