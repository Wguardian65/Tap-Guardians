import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import build, dark_parts  # noqa: E402

PART_SCALE = 2
ID = 'morrigan-void-regent'
PARTS = dark_parts(
    'b',
    skirt=dict(box=(90, 396, 180, 487), main=0.3, tol=26),
    shards=dict(box=(256, 396, 318, 487), main=0.3, tol=26),
    portal=dict(box=(318, 396, 398, 487), soft=True, fill=True),
    flame=dict(box=(400, 396, 470, 487), soft=True),
)
PARTS['staff'] = PARTS.pop('weapon_src')


def layout(Layout):
    return build(Layout, ID, 1.4, weapon='staff', weapon_grip=(0.5, 0.6), weapon_rot=0.0, weapon_scale=0.7, arm_in=16, torso_over=18, extras=[
        dict(img='portal', at=('torso', 0, -6), layer='back', add=True, alpha=0.7, scale=1.3,
             idle={'rot': 0.05, 'rotSpeed': 0.7, 'alpha': 0.2, 'alphaSpeed': 1.6, 'sx': 0.04, 'sy': 0.04, 'scaleSpeed': 1.6}),
        dict(img='flame', at=('feet', 0, -4), layer='back', add=True, alpha=0.6, scale=1.1,
             idle={'alpha': 0.2, 'alphaSpeed': 1.9, 'sx': 0.05, 'sy': 0.07, 'scaleSpeed': 1.9}),
        dict(img='skirt', at=('legs', 0, -8), pivot=(0.5, 0.05), layer='back', scale=0.8,
             idle={'rot': 0.012, 'rotSpeed': 1.3, 'sx': 0.01, 'scaleSpeed': 1.5}),
        dict(img='shards', at=('torso', 0, -20), layer='front', scale=0.8,
             idle={'rot': 0.05, 'rotSpeed': 0.9, 'y': 3, 'moveSpeed': 1.2}),
    ])
