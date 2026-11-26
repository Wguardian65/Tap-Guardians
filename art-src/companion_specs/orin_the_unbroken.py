import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import build, dark_parts  # noqa: E402

PART_SCALE = 2
ID = 'orin-the-unbroken'
PARTS = dark_parts(
    'b',
    cloak=dict(box=(92, 396, 182, 487), main=0.3, tol=26),
    chain=dict(box=(184, 396, 270, 487), main=0.3, tol=26),
    claws=dict(box=(270, 396, 336, 487), soft=True),
    banner=dict(box=(338, 396, 396, 487), main=0.3, tol=26),
    embers=dict(box=(398, 396, 470, 487), soft=True),
)
PARTS['axe'] = PARTS.pop('weapon_src')


def layout(Layout):
    return build(Layout, ID, 1.4, weapon='axe', weapon_grip=(0.4, 0.72), weapon_rot=0.2, weapon_scale=0.8, arm_in=16, torso_over=18, extras=[
        dict(img='embers', at=('torso', 0, -10), layer='back', add=True, alpha=0.6, scale=1.5,
             idle={'alpha': 0.2, 'alphaSpeed': 2.2, 'y': 2, 'moveSpeed': 1.2}),
        dict(img='cloak', at=('torso', 0, -2), pivot=(0.5, 0.08), layer='back', scale=0.9,
             idle={'rot': 0.012, 'rotSpeed': 1.3, 'sx': 0.01, 'scaleSpeed': 1.5}),
        dict(img='chain', at=('torso', 0, 6), layer='back', scale=0.8, alpha=0.9,
             idle={'rot': 0.03, 'rotSpeed': 0.8, 'sx': 0.02, 'scaleSpeed': 1.5}),
        dict(img='banner', at=('legs', 0, -14), pivot=(0.5, 0.05), layer='mid', scale=0.6,
             idle={'rot': 0.015, 'rotSpeed': 1.3, 'sy': 0.01, 'scaleSpeed': 1.4}),
    ])
