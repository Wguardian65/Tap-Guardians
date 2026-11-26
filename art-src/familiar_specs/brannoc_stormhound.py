import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import build, dark_parts  # noqa: E402

PART_SCALE = 2
ID = 'brannoc-stormhound'
PARTS = dark_parts(
    'a',
    wolf=dict(box=(96, 418, 172, 487), main=0.3, tol=26),
    tail=dict(box=(174, 420, 238, 484), main=0.3, tol=26),
    banner=dict(box=(240, 420, 306, 487), main=0.3, tol=26),
    bolt=dict(box=(308, 420, 380, 487), soft=True),
    ring=dict(box=(380, 424, 472, 486), soft=True),
)
PARTS['weapon'] = PARTS.pop('weapon_src')


def layout(Layout):
    return build(Layout, ID, 1.5, weapon='weapon', weapon_grip=(0.42, 0.78), weapon_rot=0.2, weapon_scale=0.8, arm_in=16, torso_over=18, extras=[
        dict(img='bolt', at=('torso', 0, -10), layer='back', add=True, alpha=0.6, scale=1.7,
             idle={'alpha': 0.2, 'alphaSpeed': 2.2, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 2.2}),
        dict(img='ring', at=('feet', 0, -2), layer='back', add=True, alpha=0.7, scale=1.2,
             idle={'alpha': 0.2, 'alphaSpeed': 1.8, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.8}),
        dict(img='tail', at=('legs', 38, -6), pivot=(0.15, 0.7), layer='back', scale=0.9,
             idle={'rot': 0.06, 'rotSpeed': 1.4, 'sx': 0.03, 'scaleSpeed': 1.4}),
        dict(img='banner', at=('legs', 0, -14), pivot=(0.5, 0.05), layer='mid', scale=0.55,
             idle={'rot': 0.015, 'rotSpeed': 1.3, 'sy': 0.01, 'scaleSpeed': 1.4}),
        dict(img='wolf', at=('shoulder_l', 0, -4), layer='front', scale=0.5,
             idle={'rot': 0.02, 'rotSpeed': 1.2, 'y': 0.6, 'moveSpeed': 1.4}),
    ])
