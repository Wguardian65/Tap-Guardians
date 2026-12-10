#!/usr/bin/env python3
"""Writes src/rendering/art/guardianGrips.ts from grips.json and the body atlases.

    python3 art-src/gear_art/grips.py

For every painted Guardian body that holds no painted weapon, each of its five frames gets the spot
where the equipped weapon's grip sits (his fist) and the weapon's angle, in rig units relative to the
torso pivot (feet, bottom centre of the frame). The angle follows the forearm: from the chest out
through the fist, so a punch carries the blade forward and a fist at the hip holds it upright.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
HD = ROOT / 'public/assets/guardian/hd'
OUT = ROOT / 'src/rendering/art/guardianGrips.ts'
FRAMES = ['body', 'atk_windup', 'atk_strike', 'atk_impact', 'atk_recover']
IMG_SCALE = 0.5  # GUARDIAN_HD_IMG_SCALE


def angle(frame: str, fx: float, fy: float, w: int, h: int, hand: str) -> float:
    side = 1 if hand == 'right' else -1
    cx, cy = w * (0.5 + 0.06 * side), h * 0.3
    dx, dy = fx - cx, fy - cy
    if dy > h * 0.06 and frame in ('body', 'atk_windup', 'atk_recover'):
        # Fist at the hip or chambered: hold the weapon upright, leaning a little outward.
        return 0.22 * side
    # Along the forearm, pulled a third of the way back toward upright so blades read as held.
    a = math.atan2(dx, -dy) * 0.7
    if frame == 'atk_recover':
        a = max(-0.45, min(0.45, a))  # guard: blade raised, not thrust out
    return a


def main() -> None:
    data = json.loads((HERE / 'grips.json').read_text())
    lines = [
        '// Written by art-src/gear_art/grips.py from grips.json. Do not edit by hand.',
        '/** Where the held weapon sits in each painted frame: rig units from the feet, and its angle (radians). */',
        'export interface Grip {',
        '  x: number;',
        '  y: number;',
        '  rot: number;',
        '}',
        '',
        '/** Body id -> frame name -> grip. Bodies that paint their own weapon are not listed. */',
        'export const GUARDIAN_GRIPS: Record<string, Record<string, Grip>> = {',
    ]
    for body, spec in data.items():
        if body.startswith('_'):
            continue
        frames = json.loads((HD / f'guardian-{body}.json').read_text())['frames']
        lines.append(f"  '{body}': {{")
        for name, point in zip(FRAMES, spec['points']):
            fx, fy = point[0], point[1]
            hand = point[2] if len(point) > 2 else spec['hand']
            f = frames[name]['frame']
            w, h = f['w'], f['h']
            x = (fx - w / 2) * IMG_SCALE
            y = (fy - h) * IMG_SCALE
            rot = angle(name, fx, fy, w, h, hand)
            lines.append(f'    {name}: {{ x: {x:.1f}, y: {y:.1f}, rot: {rot:.3f} }},')
        lines.append('  },')
    lines.append('};')
    OUT.write_text('\n'.join(lines) + '\n')
    print('wrote', OUT.relative_to(ROOT), len(data) - 1, 'bodies')


if __name__ == '__main__':
    main()
