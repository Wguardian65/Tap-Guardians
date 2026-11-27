import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'seraphina-flamecaller'
PARTS = {
    'head': B(130, 22, 300, 156, holes=None),
    'torso': B(315, 22, 470, 156, holes=None),
    'arm_l': B(480, 22, 625, 156, holes=None),
    'arm_r': B(628, 22, 780, 156, holes=None),
    'leg_l': B(195, 190, 290, 370, holes=None),
    'leg_r': B(335, 190, 430, 370, holes=None),
    'wings': B(415, 190, 780, 370, clear=[(775, 426, 950, 456)]),
    'staff': B(175, 400, 420, 584, upright=True),
    'orbiters': FX(455, 415, 750, 584, fill=False),
}


def layout(Layout):
    return build(Layout, ID, 0.62, weapon='staff', weapon_grip=(0.5, 0.62), weapon_rot=0.0, weapon_scale=0.9, arm_in=10, torso_over=14,
                 extras=[
        sway('wings', ('torso', 0, -20), scale=0.8),
        hover('orbiters', ('torso', 0, -14), scale=1.0, layer='back', add=True, alpha=0.75),
    ])
