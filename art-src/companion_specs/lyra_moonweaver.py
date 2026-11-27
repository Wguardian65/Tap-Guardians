import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'lyra-moonweaver'
PARTS = {
    'head': B(120, 22, 310, 184, holes=None),
    'torso': B(340, 22, 480, 184, holes=None),
    'arm_l': B(495, 22, 635, 184, holes=None),
    'arm_r': B(640, 22, 780, 184, holes=None),
    'leg_l': B(165, 212, 270, 392, holes=None),
    'leg_r': B(325, 212, 430, 392, holes=None),
    'cape': B(490, 212, 765, 402),
    'staff': B(160, 424, 265, 596, upright=True),
    'moon': FX(370, 450, 490, 570),
    'orbiters': FX(550, 448, 770, 596, fill=False),
}


def layout(Layout):
    return build(Layout, ID, 0.54, weapon='staff', weapon_grip=(0.5, 0.62), weapon_rot=0.0, weapon_scale=0.9, arm_in=10, torso_over=14,
                 extras=[
        sway('cape', ('torso', 0, -4), scale=0.8),
        glow('moon', ('torso', 0, -20), scale=0.9, alpha=0.7),
        hover('orbiters', ('torso', 0, -14), scale=1.0, layer='back', add=True, alpha=0.75),
    ])
