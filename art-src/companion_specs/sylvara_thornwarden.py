import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import B, FX, build, glow, hover, sway  # noqa: E402

ID = 'sylvara-thornwarden'
PARTS = {
    'head': B(130, 22, 300, 182, holes=None, page=(240, 233, 224), tol=48),
    'torso': B(310, 22, 480, 182, holes=None),
    'arm_l': B(490, 22, 630, 172, holes=None),
    'arm_r': B(632, 22, 780, 182, holes=None, page=(240, 233, 224), tol=48),
    'leg_l': B(170, 212, 285, 396, holes=None),
    'leg_r': B(330, 212, 440, 396, holes=None),
    'wings': B(425, 212, 770, 396),
    'staff': B(160, 425, 380, 594, upright=True),
    'leaves': FX(420, 440, 760, 594, fill=False),
}


def layout(Layout):
    return build(Layout, ID, 0.55, weapon='staff', weapon_grip=(0.5, 0.62), weapon_rot=0.0, weapon_scale=0.9, arm_in=10, torso_over=14,
                 extras=[
        sway('wings', ('torso', 0, -20), scale=0.8),
        hover('leaves', ('torso', 0, -14), scale=1.0, layer='back', add=True, alpha=0.75),
    ])
