import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'thorne-iron-sentinel'
PARTS = {
    'head': B(145, 22, 275, 162, holes=None),
    'torso': B(300, 22, 478, 162, holes=None),
    'arm_l': B(495, 22, 610, 162, holes=None),
    'arm_r': B(625, 22, 755, 162, holes=None),
    'leg_l': B(190, 196, 290, 340, holes=None),
    'leg_r': B(350, 196, 455, 340, holes=None),
    'banner': B(535, 190, 725, 410),
    'shield': B(150, 368, 285, 550),
    'hammer': B(315, 362, 545, 548, upright=True),
    'orbiters': FX(520, 445, 750, 548, fill=False),
}


def layout(Layout):
    return build(Layout, ID, 0.66, weapon='hammer', weapon_grip=(0.5, 0.8), weapon_rot=0.2, weapon_scale=0.9, arm_in=10, torso_over=14, second_weapon=('shield', (0.5, 0.3), 0.8, 0.0),
                 extras=[
        sway('banner', ('legs', 0, -20), pivot=(0.5, 0.05), layer='mid', scale=0.6),
        hover('orbiters', ('torso', 0, -14), scale=1.0, layer='back', add=True, alpha=0.75),
    ])
