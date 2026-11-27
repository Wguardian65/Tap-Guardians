import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'ysolde-glassmaiden'
PARTS = {
    'head': B(135, 22, 310, 182, holes=None),
    'torso': B(315, 22, 480, 182, holes=None),
    'arm_l': B(485, 22, 635, 182, holes=None),
    'arm_r': B(638, 22, 775, 182, holes=None),
    'leg_l': B(185, 215, 290, 396, holes=None, tol=16),
    'leg_r': B(340, 215, 440, 396, holes=None, tol=16),
    'wings': B(440, 215, 785, 396),
    'staff': B(135, 432, 480, 588, upright=True),
    'shards': FX(495, 432, 760, 588, fill=False),
}


def layout(Layout):
    return build(Layout, ID, 0.56, weapon='staff', weapon_grip=(0.5, 0.62), weapon_rot=0.0, weapon_scale=0.9, arm_in=10, torso_over=14,
                 extras=[
        sway('wings', ('torso', 0, -20), scale=0.8),
        hover('shards', ('torso', 0, -14), scale=1.0, layer='back', add=True, alpha=0.75),
    ])
