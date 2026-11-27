import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'brannoc-stormhound'
PARTS = {
    'head': B(145, 22, 310, 170, holes=None),
    'torso': B(315, 22, 490, 170, holes=None),
    'arm_l': B(495, 22, 625, 170, holes=None),
    'arm_r': B(628, 22, 765, 170, holes=None),
    'leg_l': B(185, 200, 295, 366, holes=None),
    'leg_r': B(365, 200, 475, 366, holes=None),
    'tail': B(525, 200, 760, 366),
    'axe': B(145, 395, 470, 545, upright=True),
    'fx': FX(490, 410, 760, 545),
}


def layout(Layout):
    return build(Layout, ID, 0.61, weapon='axe', weapon_grip=(0.5, 0.78), weapon_rot=0.2, weapon_scale=0.9, arm_in=10, torso_over=14,
                 extras=[
        glow('fx', ('feet', 0, -20), scale=0.9, alpha=0.7),
        sway('tail', ('legs', 40, -10), pivot=(0.15, 0.7), scale=0.7),
    ])
