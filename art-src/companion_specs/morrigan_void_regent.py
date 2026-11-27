import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'morrigan-void-regent'
PARTS = {
    'head': B(110, 24, 305, 182, holes=None),
    'torso': B(300, 24, 470, 182, holes=None),
    'arm_l': B(480, 22, 625, 182, holes=None),
    'arm_r': B(628, 22, 780, 182, holes=None),
    'leg_l': B(170, 212, 280, 396, holes=None),
    'leg_r': B(350, 212, 420, 396, holes=None),
    'cape': B(465, 212, 775, 398),
    'staff': B(140, 426, 260, 602, upright=True),
    'rift': FX(300, 440, 525, 600),
    'orbiters': FX(530, 430, 780, 602, fill=False),
}


def layout(Layout):
    return build(Layout, ID, 0.54, weapon='staff', weapon_grip=(0.5, 0.62), weapon_rot=0.0, weapon_scale=0.9, arm_in=10, torso_over=14,
                 extras=[
        sway('cape', ('torso', 0, -4), scale=0.8),
        glow('rift', ('torso', 0, -10), scale=0.8, alpha=0.7),
        hover('orbiters', ('torso', 0, -14), scale=1.0, layer='back', add=True, alpha=0.75),
    ])
