import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'vex-shadow-archer'
PARTS = {
    'head': B(140, 22, 282, 162, holes=None),
    'torso': B(320, 22, 480, 162, holes=None),
    'arm_l': B(495, 22, 625, 162, holes=None),
    'arm_r': B(628, 22, 765, 162, holes=None),
    'leg_l': B(185, 196, 295, 368, holes=None),
    'leg_r': B(355, 196, 455, 368, holes=None),
    'cape': B(490, 196, 780, 372, clear=[(815, 426, 950, 456)], holes=30),
    'bow': B(95, 402, 400, 540, upright=True),
    'quiver': B(405, 398, 525, 548),
    'scarf': B(565, 420, 770, 548),
}


def layout(Layout):
    return build(Layout, ID, 0.6, weapon='bow', weapon_grip=(0.5, 0.5), weapon_rot=0.0, weapon_scale=0.9, arm_in=10, torso_over=14,
                 extras=[
        sway('cape', ('torso', 0, -4), scale=0.8),
        sway('quiver', ('torso', 10, 10), layer='torso', scale=0.7),
        sway('scarf', ('head', 0, 40), scale=0.6, layer='front'),
    ])
