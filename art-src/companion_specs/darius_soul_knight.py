import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'darius-soul-knight'
PARTS = {
    'head': B(125, 22, 285, 170, holes=None),
    'torso': B(320, 22, 475, 170, holes=None),
    'arm_l': B(495, 22, 635, 170, holes=None),
    'arm_r': B(640, 22, 780, 170, holes=None),
    'leg_l': B(170, 200, 280, 378, holes=None),
    'leg_r': B(340, 200, 455, 378, holes=None),
    'cape': B(490, 200, 775, 384),
    'greatsword': B(95, 410, 335, 590, upright=True),
    'wings': B(305, 425, 590, 580),
    'orbiters': FX(585, 440, 780, 590, fill=False),
}


def layout(Layout):
    return build(Layout, ID, 0.61, weapon='greatsword', weapon_grip=(0.5, 0.78), weapon_rot=0.15, weapon_scale=0.8, arm_in=10, torso_over=14,
                 extras=[
        sway('cape', ('torso', 0, -4), scale=0.8),
        sway('wings', ('torso', 0, -20), scale=0.7),
        hover('orbiters', ('torso', 0, -14), scale=1.0, layer='back', add=True, alpha=0.75),
    ])
