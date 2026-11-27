import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'nerith-tidecaller'
PARTS = {
    'head': B(140, 22, 305, 170, holes=None),
    'torso': B(315, 22, 490, 170, holes=None),
    'arm_l': B(495, 22, 625, 170, holes=None),
    'arm_r': B(628, 22, 780, 170, holes=None),
    'leg_l': B(190, 205, 290, 372, holes=None),
    'leg_r': B(350, 205, 455, 372, holes=None),
    'wings': B(455, 205, 790, 372),
    'trident': B(150, 408, 495, 540, upright=True),
    'bubbles': FX(495, 425, 750, 540, fill=False),
}


def layout(Layout):
    return build(Layout, ID, 0.6, weapon='trident', weapon_grip=(0.5, 0.62), weapon_rot=0.0, weapon_scale=0.9, arm_in=10, torso_over=14,
                 extras=[
        sway('wings', ('torso', 0, -20), scale=0.8),
        hover('bubbles', ('torso', 0, -14), scale=1.0, layer='back', add=True, alpha=0.75),
    ])
