import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import FX1, FX2, FX3, build, light_parts  # noqa: E402

PART_SCALE = 2
ID = 'vex-shadow-archer'
PARTS = light_parts(
    bow=dict(box=(398, 142, 462, 288), main=0.3),
    quiver=dict(box=(400, 320, 456, 362), main=0.3),
    scarf=dict(box=FX1, main=0.3),
    leaves=dict(box=FX2, soft=True),
    shade=dict(box=FX3, main=0.3),
)


def layout(Layout):
    return build(Layout, ID, 1.85, weapon='bow', weapon_grip=(0.5, 0.5), weapon_rot=0.0, weapon_scale=0.7, arm_in=16, torso_over=18, extras=[
        dict(img='shade', at=('torso', 0, 6), layer='back', alpha=0.35, scale=1.5,
             idle={'alpha': 0.12, 'alphaSpeed': 1.4, 'sx': 0.03, 'scaleSpeed': 1.4}),
        dict(img='quiver', at=('torso', -26, -6), pivot=(0.5, 0.6), layer='back', rot=0.3, scale=0.7,
             idle={'rot': 0.01, 'rotSpeed': 1.5, 'phase': 0.8}),
        dict(img='scarf', at=('torso', 0, -34), pivot=(0.5, 0.1), layer='front', scale=0.6,
             idle={'rot': 0.03, 'rotSpeed': 1.6, 'sx': 0.02, 'scaleSpeed': 1.7}),
        dict(img='leaves', at=('torso', 0, 0), layer='back', add=True, alpha=0.5, scale=1.0,
             idle={'rot': 0.06, 'rotSpeed': 0.8, 'alpha': 0.2, 'alphaSpeed': 1.7}),
    ])
