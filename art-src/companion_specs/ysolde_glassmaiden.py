import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import build, dark_parts  # noqa: E402

PART_SCALE = 2
ID = 'ysolde-glassmaiden'
PARTS = dark_parts(
    'b',
    wings=dict(box=(92, 396, 202, 487), main=0.3, tol=26),
    shards=dict(box=(272, 396, 318, 487), main=0.3, tol=26),
    ring=dict(box=(320, 396, 396, 487), soft=True),
    burst=dict(box=(398, 396, 470, 487), soft=True, fill=True),
)
PARTS['wand'] = PARTS.pop('weapon_src')


def layout(Layout):
    return build(Layout, ID, 1.35, weapon='wand', weapon_grip=(0.5, 0.62), weapon_rot=0.0, weapon_scale=0.75, arm_in=16, torso_over=18, extras=[
        dict(img='wings', at=('torso', 0, -2), layer='back', scale=1.4, alpha=0.95,
             idle={'sx': 0.025, 'sy': 0.015, 'scaleSpeed': 1.4}),
        dict(img='burst', at=('feet', 0, -4), layer='back', add=True, alpha=0.6, scale=1.1,
             idle={'alpha': 0.2, 'alphaSpeed': 1.9, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.9}),
        dict(img='ring', at=('torso', 0, 0), layer='front', add=True, alpha=0.5, scale=1.2,
             idle={'rot': 0.06, 'rotSpeed': 0.8, 'alpha': 0.2, 'alphaSpeed': 1.7}),
        dict(img='shards', at=('torso', 0, -14), layer='front', scale=0.8,
             idle={'rot': 0.05, 'rotSpeed': 0.9, 'y': 3, 'moveSpeed': 1.2}),
    ])
