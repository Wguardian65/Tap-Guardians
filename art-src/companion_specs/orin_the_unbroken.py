import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'orin-the-unbroken'
PARTS = {
    'head': B(110, 22, 305, 174, holes=None),
    'torso': B(310, 22, 485, 174, holes=None),
    'arm_l': B(495, 22, 625, 174, holes=None),
    'arm_r': B(628, 22, 775, 174, holes=None),
    'leg_l': B(190, 205, 295, 372, holes=None),
    'leg_r': B(350, 205, 460, 372, holes=None),
    'cape': B(485, 205, 765, 372),
    'axe': B(160, 404, 540, 558, upright=True, clear=[]),
    'ring': FX(535, 405, 770, 556, fill=False),
}


def layout(Layout):
    return build(Layout, ID, 0.58, weapon='axe', weapon_grip=(0.5, 0.78), weapon_rot=0.2, weapon_scale=0.9, arm_in=10, torso_over=14,
                 extras=[
        sway('cape', ('torso', 0, -4), scale=0.8),
        hover('ring', ('feet', 0, -6), scale=0.9, layer='back', add=True, alpha=0.8),
    ])
