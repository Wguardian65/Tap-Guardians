import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _humanoid import build  # noqa: E402

ID = 'kael-bladeborn'
PART_SCALE = 2
PARTS = {
    'head': dict(box=(226, 148, 292, 213), main=0.3),
    'torso': dict(box=(305, 150, 384, 216), main=0.3),
    'arm_l': dict(box=(232, 222, 298, 282), main=0.3),
    'arm_r': dict(box=(314, 222, 380, 282), main=0.3),
    'leg_l': dict(box=(238, 296, 292, 364), main=0.3),
    'leg_r': dict(box=(315, 296, 376, 364), main=0.3),
    'sword': dict(box=(398, 148, 466, 336), main=0.3),
    'cloak': dict(box=(222, 416, 304, 484), main=0.3),
    'halo': dict(box=(306, 414, 384, 484), soft=True, fill=True),
    'slash': dict(box=(388, 414, 470, 484), soft=True),
}


def layout(Layout):
    return build(Layout, ID, 1.85, weapon='sword', weapon_grip=(0.5, 0.72), weapon_rot=0.2, weapon_scale=0.62, arm_in=16, torso_over=18, extras=[
        dict(img='cloak', at=('torso', 0, 0), pivot=(0.5, 0.08), layer='back', scale=1.5,
             idle={'rot': 0.012, 'rotSpeed': 1.3, 'sx': 0.01, 'scaleSpeed': 1.5}),
        dict(img='halo', at=('head', 0, 0), layer='back', add=True, alpha=0.7, scale=1.1,
             idle={'alpha': 0.2, 'alphaSpeed': 1.6, 'sx': 0.05, 'sy': 0.05, 'scaleSpeed': 1.6}),
    ])
