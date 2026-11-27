import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'kael-bladeborn'
PARTS = {
    'head': B(150, 22, 295, 170, holes=None),
    'torso': B(320, 22, 485, 170, holes=None),
    'arm_l': B(505, 22, 625, 170, holes=None),
    'arm_r': B(628, 22, 765, 170, holes=None),
    'leg_l': B(160, 198, 300, 366, holes=None),
    'leg_r': B(330, 198, 470, 366, holes=None),
    'cape': B(500, 198, 775, 366),
    'shield': B(160, 392, 290, 552),
    'sword': B(330, 392, 560, 552, upright=True),
    'sun': FX(565, 392, 775, 552),
}


def layout(Layout):
    return build(Layout, ID, 0.58, weapon='sword', weapon_grip=(0.5, 0.78), weapon_rot=0.2, weapon_scale=0.9, arm_in=10, torso_over=14, second_weapon=('shield', (0.5, 0.35), 0.8, 0.0),
                 extras=[
        sway('cape', ('torso', 0, -4), scale=0.8),
        glow('sun', ('torso', 0, -10), scale=0.8, alpha=0.7),
    ])
