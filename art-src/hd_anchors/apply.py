#!/usr/bin/env python3
"""Writes the hand-placed anchors into the HD rig layouts.

Each anchor is a fraction (0..1 from the left, 0..1 from the top) of the painting. They become world units
relative to the figure's feet, so the game can put a glow on the orb of a staff, start a trail at the tip of an axe,
or launch a bolt from the right hand without knowing anything about the painting.

  tip      business end of the main weapon (trail and spear/axe flashes)
  tip2     second weapon (twin daggers)
  muzzle   where arrows and bolts leave from
  glows    soft additive lights that pulse: [fx, fy, radius, colour, speed, strength]

Usage: python3 art-src/hd_anchors/apply.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LAYOUTS = ROOT / 'src/rendering/art/companions/layouts.hd.json'

ANCHORS = {
    # Guardians
    'crimson-reaver': {'tip': [0.8, 0.2], 'muzzle': [0.8, 0.2],
                       'glows': [[0.52, 0.12, 14, '#ff3a2a', 2.1, 0.9], [0.78, 0.24, 30, '#ff4a3a', 1.6, 0.5], [0.56, 0.37, 12, '#ff5a4a', 1.2, 0.6]]},
    'voidcaller': {'tip': [0.8, 0.14], 'muzzle': [0.8, 0.14],
                   'glows': [[0.8, 0.14, 40, '#c46bff', 1.5, 0.9], [0.49, 0.2, 14, '#b45cff', 2.0, 0.8], [0.55, 0.37, 12, '#d88bff', 1.1, 0.6]]},
    'verdant-shade': {'tip': [0.3, 0.67], 'tip2': [0.95, 0.62], 'muzzle': [0.95, 0.62],
                      'glows': [[0.3, 0.67, 24, '#3ff0c0', 1.9, 0.8], [0.95, 0.62, 24, '#3ff0c0', 1.7, 0.8], [0.47, 0.22, 12, '#7dffe0', 2.2, 0.8]]},
    'nightbow-ranger': {'tip': [0.8, 0.5], 'muzzle': [0.78, 0.55],
                        'glows': [[0.78, 0.55, 26, '#5aa8ff', 1.8, 0.9], [0.5, 0.17, 12, '#9ad0ff', 2.0, 0.8], [0.12, 0.09, 22, '#5aa8ff', 1.2, 0.4]]},
    'frostward': {'tip': [0.85, 0.07], 'muzzle': [0.85, 0.07],
                  'glows': [[0.85, 0.1, 40, '#7fe8ff', 1.4, 0.85], [0.52, 0.3, 14, '#9ff3ff', 2.1, 0.9], [0.47, 0.47, 18, '#7fe8ff', 1.2, 0.6]]},
    # Companions
    'kael-bladeborn': {'muzzle': [0.5, 0.5], 'glows': [[0.5, 0.2, 22, '#ffd27a', 1.3, 0.7], [0.9, 0.45, 30, '#ffd27a', 1.1, 0.6]]},
    'lyra-moonweaver': {'muzzle': [0.8, 0.28], 'glows': [[0.1, 0.12, 40, '#cfe6ff', 1.3, 0.8], [0.8, 0.28, 18, '#bcd8ff', 1.8, 0.7]]},
    'thorne-iron-sentinel': {'muzzle': [0.5, 0.5], 'glows': [[0.2, 0.87, 36, '#ffb347', 1.7, 0.8], [0.82, 0.48, 26, '#ffcf70', 1.2, 0.6]]},
    'seraphina-flamecaller': {'muzzle': [0.8, 0.25], 'glows': [[0.19, 0.1, 40, '#ff9a3c', 2.2, 0.9], [0.8, 0.25, 24, '#ffb347', 2.6, 0.8]]},
    'vex-shadow-archer': {'muzzle': [0.78, 0.52], 'glows': [[0.78, 0.55, 22, '#8dffb0', 1.8, 0.8], [0.5, 0.13, 12, '#c8ffd8', 1.6, 0.5]]},
    'darius-soul-knight': {'muzzle': [0.5, 0.5], 'glows': [[0.7, 0.55, 28, '#c7a8ff', 1.5, 0.7], [0.12, 0.3, 26, '#7fe8ff', 1.3, 0.8], [0.5, 0.11, 12, '#9ff3ff', 2.0, 0.8]]},
    'brannoc-stormhound': {'muzzle': [0.5, 0.5], 'glows': [[0.76, 0.32, 36, '#8fd8ff', 3.0, 0.7], [0.1, 0.4, 28, '#8fd8ff', 2.6, 0.6]]},
    'sylvara-thornwarden': {'muzzle': [0.5, 0.3], 'glows': [[0.12, 0.1, 36, '#d8ff7a', 1.5, 0.9]]},
    'nerith-tidecaller': {'muzzle': [0.8, 0.2], 'glows': [[0.12, 0.1, 30, '#7fe8ff', 1.5, 0.8], [0.8, 0.2, 22, '#9ff3ff', 1.9, 0.6]]},
    'ysolde-glassmaiden': {'muzzle': [0.5, 0.3], 'glows': [[0.5, 0.1, 22, '#ffffff', 1.4, 0.7], [0.17, 0.52, 20, '#bfeaff', 1.9, 0.6]]},
    'orin-the-unbroken': {'muzzle': [0.5, 0.5], 'glows': [[0.62, 0.78, 34, '#ff7a5a', 1.4, 0.6]]},
    'morrigan-void-regent': {'muzzle': [0.78, 0.22], 'glows': [[0.1, 0.12, 40, '#ff7bff', 1.6, 0.9], [0.78, 0.22, 22, '#ff7bff', 2.1, 0.8]]},
}


def world(layout, f):
    return [round((f[0] - 0.5) * layout['width'], 1), round((f[1] - 1.0) * layout['height'], 1)]


def main():
    docs = json.loads(LAYOUTS.read_text())
    for cid, a in ANCHORS.items():
        layout = docs[cid]
        out = {}
        for name in ('tip', 'tip2', 'muzzle'):
            if name in a:
                x, y = world(layout, a[name])
                out[name] = {'x': x, 'y': y}
        glows = []
        for fx, fy, r, color, speed, strength in a.get('glows', []):
            x, y = world(layout, [fx, fy])
            glows.append({'x': x, 'y': y, 'r': r, 'color': color, 'speed': speed, 'a': strength})
        out['glows'] = glows
        layout['anchors'] = out
        for part in layout['parts']:
            if part['name'] in ('torso', 'glow'):
                part['bend'] = True
            if part['name'] == 'torso':
                part['idle'] = {'x': 1.6, 'moveSpeed': round(0.8 + 0.07 * (sum(map(ord, cid)) % 9), 2),
                                'phase': round((sum(map(ord, cid)) % 17) * 0.37, 2)}
    LAYOUTS.write_text(json.dumps(docs, indent=1) + '\n')
    print('anchors written for', len(ANCHORS), 'figures')


if __name__ == '__main__':
    main()
