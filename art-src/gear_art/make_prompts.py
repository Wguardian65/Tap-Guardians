#!/usr/bin/env python3
"""Writes PROMPTS.md: one ChatGPT image prompt for every equipment piece in the game.

The gear list comes from the game itself, so nothing is missed when gear is added:

    node --experimental-strip-types --no-warnings --import ./art-src/gear_art/reg.mjs \
        art-src/gear_art/dump.mjs "$PWD" > art-src/gear_art/gear.json
    python3 art-src/gear_art/make_prompts.py
"""
from __future__ import annotations

import colorsys
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
GEAR = json.loads((HERE / 'gear.json').read_text())

GREEN = '#00FF00'
MAGENTA = '#FF00FF'

# Armor already painted on the Guardian (art in public/assets/guardian/hd/guardian-<kit>.webp).
DONE_ARMOR = {'dawn-plate', 'moon-mantle', 'ember-cuirass', 'watch-mail', 'ancient-plate'}

TIER = {
    'normal': (
        'Normal drop gear. Hand-forged and battle-worn, believable metal, leather and cloth, with one clear '
        'signature detail so it is recognisable. Handsome but grounded: no big glow, no floating parts. '
        '(The game adds rarity glow on top, so the art itself stays clean.)'
    ),
    'reward': (
        'Boss trophy, one of a kind. Treat it like a Divine relic: heavy, ancient, menacing and clearly '
        'more important than anything that drops from a chest.'
    ),
    'ascendant': (
        'Relic Vault, ASCENDANT tier (the first tier above Divine). Clearly better than anything from a '
        'chest: ornate engraved plates, crisp gold or silver trim, the set element visibly glowing in the '
        'seams and gems, a slightly bigger and bolder shape than normal gear.'
    ),
    'primordial': (
        'Relic Vault, PRIMORDIAL tier. The element is not just a decoration, it is part of the material: '
        'living fire, glass, water or light woven into the plates, strong inner glow, small particles '
        'drifting off it. A bold shape that reads instantly on a phone screen.'
    ),
    'eternal': (
        'Relic Vault, ETERNAL tier. Mythic regalia: dense filigree, sacred geometry, parts that hover a '
        'finger-width off the body, soft light radiating outward, a dramatic layered silhouette. It should '
        'look like something from a legend that players would chase for months.'
    ),
    'absolute': (
        'Relic Vault, ABSOLUTE tier, the rarest look in the whole game. Breathtaking and impossible: '
        'materials that bend light, cosmic or reality-tearing detail, a commanding oversized silhouette, '
        'yet still clearly something he wears or wields. The single coolest thing a player can own.'
    ),
}


def is_greenish(hex_colour: str) -> bool:
    r, g, b = (int(hex_colour[i:i + 2], 16) / 255 for i in (1, 3, 5))
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    return s > 0.25 and 0.17 < h < 0.55


def key_colour(palette: dict | None, words: str = '') -> str:
    if palette and any(is_greenish(palette[k]) for k in ('primary', 'secondary', 'glow')):
        return MAGENTA
    if any(w in words.lower() for w in ('green', 'verdant', 'venom', 'viridian', 'briar', 'thorn', 'sap')):
        return MAGENTA
    return GREEN


def colours(p: dict) -> str:
    return (f"main {p['primary']}, highlight {p['secondary']}, metal {p['metal']}, "
            f"glow {p['glow']}, cloth {p['cloth']}")


def block(text: str) -> str:
    return '```text\n' + text.strip() + '\n```\n'


def describe(item: dict, set_info: dict | None) -> str:
    parts = [f"{item['name']}"]
    if set_info:
        parts.append(f"from the {set_info['name']} set ({set_info['look']})")
    if item.get('motif'):
        parts.append(f"Design idea: {item['motif']}.")
    parts.append(f"Story: {item['lore']}")
    if set_info and set_info.get('palette'):
        parts.append(f"Colours: {colours(set_info['palette'])}.")
    return ' '.join(parts)


# ---------------------------------------------------------------------------------------------
# Collect pieces with their tier and set info.
vault_by_piece = {}
for s in GEAR['vault']:
    for slot, p in s['pieces'].items():
        vault_by_piece[p['id']] = (s, slot, p)

pieces = []  # (slot, tier, item, set_info)
for b in GEAR['bases']:
    if b['id'] in vault_by_piece:
        s, slot, p = vault_by_piece[b['id']]
        item = dict(b, motif=p['motif'])
        pieces.append((slot, s['rarity'], item, s))
    else:
        set_info = next((x for x in GEAR['sets'] if x['id'] == b['set']), None)
        set_info = {'name': set_info['name'], 'look': set_info['lore']} if set_info else None
        pieces.append((b['slot'], 'reward' if b['reward'] else 'normal', b, set_info))

# Extra line for armor: the silhouette should grow with the tier.
ARMOR_SHAPE = {
    'normal': 'Close-fitting, practical silhouette.',
    'reward': 'Imposing, heavy silhouette.',
    'ascendant': 'Slightly broader shoulders and a sculpted chest.',
    'primordial': 'Large shaped pauldrons and a raised collar or crest.',
    'eternal': 'Layered pauldrons, floating ornaments and a long sweeping cape.',
    'absolute': 'Great pauldrons, crown-like collar and a flowing elemental cape: the biggest silhouette in the game.',
}

TIER_ORDER = ['normal', 'reward', 'ascendant', 'primordial', 'eternal', 'absolute']
pieces.sort(key=lambda x: TIER_ORDER.index(x[1]))

FILE_PREFIX = {'armor': 'armor', 'helmet': 'helmet', 'weapon': 'weapon', 'aura': 'aura', 'attackEffect': 'trail'}

# ---------------------------------------------------------------------------------------------
out: list[str] = []
w = out.append

w('# Tap Guardians gear art: ChatGPT prompts\n')
w('Generated by `art-src/gear_art/make_prompts.py` from the game\'s own gear list '
  f'({len(GEAR["bases"])} pieces). Do not edit by hand; re-run the script.\n')
w('''
## Why the art is made this way

Pasting an item icon on top of the Guardian can never look worn, because the icon was not painted at
his angle, light or size. So:

- **Armor** is painted *on the Guardian himself*, in his exact pose, plus his four attack poses.
  These become whole new Guardian bodies in the game, like the five armor sets that already look right.
- **Helmets** are painted *on his head* at his head's angle, and the game swaps his head for that painting.
- **Weapons** are painted alone, upright with the grip at the bottom; the game puts the grip in his fist
  for every pose.
- **Auras** and **attack trails** are light effects on black; the game glows them behind him or along the swing.

## How to use this

1. Start a new ChatGPT chat. Attach **both** reference images from this folder,
   `guardian-reference-pose.png` and `guardian-reference-attacks.png`, and paste the **Setup message** below.
2. Then paste one piece's prompt at a time. Armor has two prompts: do the first, then the second in the
   same chat so the attack poses match.
3. Save each result with the **file name** shown above its prompt, at full size (do not screenshot).
4. Start a fresh chat (and repeat step 1) about every 8 to 10 images, or as soon as his face, hair or
   build starts drifting. That drift is the most common problem.
5. Send the files back in batches. I will cut out the background, size them, and wire them in.

**Reject and regenerate** if: his face or hair changed, the pose or camera moved, he is holding a weapon
in an armor painting, there is any text, a floor shadow, or the background is not one flat colour.

**Order to work in** (most visible first): Vault armor → weapons → Vault helmets → normal helmets → auras → trails.
''')

w('## Setup message (paste once at the start of each chat, with both reference images attached)\n')
w(block('''
You are painting game art for my mobile fantasy game, Tap Guardians. I attached two reference images of
the main character, the Guardian: a young man with dark blue-black hair with glowing cyan streaks,
glowing cyan eyes, a purple coat and a long tattered purple cape, brown boots.
Image 1 is his standing pose. Image 2 is his four attack poses in a 2x2 grid.

Rules for every image I ask for in this chat:
- Style: exactly match the references. Painterly, high-detail dark fantasy, rich colour, soft rim light,
  light coming from the upper left, crisp readable shapes that still look good small on a phone.
- When I ask for the Guardian, keep him exactly the same person: same face, hair, eyes, build and
  proportions, same pose, same camera angle, same size and position in the frame as the reference.
- Background: one perfectly flat solid colour that I name (no gradient, no floor, no shadow, no vignette).
- No text, no logos, no watermark, no frame, no UI.
- Original designs only, not copied from any existing game.
Reply "Ready" and wait for my first request.
'''))

counts = {}
for slot in ('armor', 'weapon', 'helmet', 'aura', 'attackEffect'):
    counts[slot] = sum(1 for p in pieces if p[0] == slot and not (slot == 'armor' and p[2]['id'] in DONE_ARMOR))
w(f"\n**Images to make:** {counts['armor']} armors (x2 images each), {counts['weapon']} weapons, "
  f"{counts['helmet']} helmets, {counts['aura']} auras, {counts['attackEffect']} attack trails. "
  f"Five armors ({', '.join(sorted(DONE_ARMOR))}) are already painted and are skipped.\n")

w('\n## Rarity tiers: how much cooler each one must look\n')
for t in TIER_ORDER:
    w(f'- **{t.title()}**: {TIER[t]}\n')

SECTIONS = [
    ('armor', 'Armor (painted on the Guardian)'),
    ('weapon', 'Weapons'),
    ('helmet', 'Helmets (painted on his head)'),
    ('aura', 'Auras'),
    ('attackEffect', 'Attack trails'),
]

for slot, title in SECTIONS:
    w(f'\n---\n\n## {title}\n')
    for s_, tier, item, set_info in pieces:
        if s_ != slot or (slot == 'armor' and item['id'] in DONE_ARMOR):
            continue
        pal = set_info.get('palette') if set_info else None
        name = f"{FILE_PREFIX[slot]}-{item['id']}"
        desc = describe(item, set_info)
        tier_text = TIER[tier]
        label = 'Vault ' + tier.title() if tier not in ('normal', 'reward') else tier.title()
        w(f"\n### {item['name']}  ({label})\n")

        if slot == 'armor':
            bg = key_colour(pal, desc)
            w(f'**1 of 2:** save as `{name}.png`\n')
            w(block(f'''
Repaint the Guardian from reference image 1 wearing this armour. Keep him the same person in the same
standing pose, camera angle, size and position in the frame.
Armour: {desc}
Rarity: {tier_text} {ARMOR_SHAPE[tier]}
The armour replaces his purple coat and covers chest, shoulders, arms, waist and legs, with matching
gauntlets, greaves and boots, and a cape or tassets in the same design. It must look worn and fitted to
his body, following his pose and light from the upper left.
Bare head: no helmet, hair and face fully visible. Empty hands in the same fists: no weapon, no shield.
Full body from hair to boots, nothing cropped. Portrait 1024x1536.
Background: flat solid {bg}. No floor, no shadow, no text.
'''))
            w(f'**2 of 2** (same chat, right after): save as `{name}-attacks.png`\n')
            w(block(f'''
Now paint the same armoured Guardian, identical armour, in the four attack poses of reference image 2,
in the same 2x2 grid layout: top-left wind-up, top-right strike, bottom-left impact, bottom-right
recover. Copy each pose exactly. Bare head, empty fists, no weapon.
Every figure fully inside its own quarter, nothing touching the edges or another figure.
Square 1536x1536. Background: flat solid {bg}. No text, no shadow.
'''))
        elif slot == 'helmet':
            bg = key_colour(pal, desc)
            w(f'Save as `{name}.png`\n')
            w(block(f'''
Paint only the Guardian's head and neck from reference image 1 wearing this helmet, at exactly the
same head angle and lighting as in the reference.
Helmet: {desc}
Rarity: {tier_text}
It must sit on his head the way a real helmet would at this angle. Where the helmet leaves his face or
hair visible, keep them exactly as in the reference.
Crop: head, helmet and the top of the neck only, centred, with the helmet's full shape inside the frame.
Square 1024x1024. Background: flat solid {bg}. No shoulders, no text, no shadow.
'''))
        elif slot == 'weapon':
            bg = key_colour(pal, desc)
            w(f'Save as `{name}.png`\n')
            w(block(f'''
Paint a single weapon for the Guardian, on its own, no hand and no character.
Weapon: {desc}
Rarity: {tier_text}
Upright: grip and pommel at the bottom, blade or head pointing straight up, seen slightly from the side
so it has depth, lit from the upper left in the same painted style as the references. Sized to suit a
man of his build (a one-handed or hand-and-a-half weapon unless the name says hammer, glaive, pike,
trident or lance).
The whole weapon inside the frame with a little space around it. Portrait 1024x1536.
Background: flat solid {bg}. No text, no shadow.
'''))
        elif slot == 'aura':
            w(f'Save as `{name}.png`\n')
            w(block(f'''
Paint a magical aura effect that will glow behind the Guardian. No character, no objects: light only.
Aura: {desc}
Rarity: {tier_text}
Shape: a roughly round, ring-like glow, brightest at the rim, with the middle darker so a character can
stand in front of it. Wisps, sparks or motes in the set's style around it, all inside the frame.
Square 1024x1024. Background: pure black #000000 (it is added as light in the game). No text.
'''))
        else:
            w(f'Save as `{name}.png`\n')
            w(block(f'''
Paint a single sword-swing trail effect. No character, no weapon: only the trail of light.
Trail: {desc}
Rarity: {tier_text}
Shape: one crescent arc sweeping from the upper left to the lower right, thick and bright at the
leading edge, fading and breaking into sparks or particles at the tail. All of it inside the frame.
Square 1024x1024. Background: pure black #000000 (it is added as light in the game). No text.
'''))

w('''
---

## Optional: Vault showcase cards

For the Relic Vault reveal, one dramatic picture per Vault set makes pulls feel special. Only after the
armor for that set is done, in the same chat:
''')
w(block('''
Paint the Guardian wearing the complete [SET NAME] set: the armour you painted, its helmet, holding its
weapon, with its aura behind him, in a heroic three-quarter pose, dramatic light and particles of the
set's element. Portrait 1024x1536, dark atmospheric background in the set's colours. No text.
'''))

(HERE / 'PROMPTS.md').write_text(''.join(out))
print('wrote', HERE / 'PROMPTS.md', sum(len(x) for x in out), 'chars')


# =============================================================================================
# BATCHES.md: about ten pastes instead of one per piece. Each chat gets one message holding its
# whole list; the user then only types "next". Small pieces come six to an image and are cut
# apart by slice_sheets.py (cells read row by row, left to right).
ARMOR_PER_CHAT = 4          # 8 images per chat keeps the Guardian from drifting
SHEETS_PER_CHAT = 5
PER_SHEET = 6
SHEET_LAYOUT = {
    'weapon': ('6 columns and 1 row', 'landscape 1536x1024', 'each weapon upright, grip at the bottom, '
               'tip pointing up, filling the height of its column'),
    'helmet': ('3 columns and 2 rows', 'landscape 1536x1024', "each one painted on the Guardian's head and "
               'neck at the same head angle as reference image 1, head and helmet only'),
    'aura': ('3 columns and 2 rows', 'landscape 1536x1024', 'each a round ring of light, brightest at the '
             'rim, darker in the middle, light only with no character'),
    'attackEffect': ('3 columns and 2 rows', 'landscape 1536x1024', 'each one crescent sword-swing trail '
                     'sweeping from upper left to lower right, light only'),
}
SHEET_BG = {'weapon': None, 'helmet': None, 'aura': '#000000', 'attackEffect': '#000000'}


def short(item: dict, set_info: dict | None, tier: str) -> str:
    bits = [f"{item['name']} ({'Vault ' + tier.title() if tier not in ('normal', 'reward') else tier.title()})"]
    if set_info:
        bits.append(f"{set_info['name']} set: {set_info['look']}")
    if item.get('motif'):
        bits.append(f"idea: {item['motif']}")
    bits.append(item['lore'])
    if set_info and set_info.get('palette'):
        bits.append('colours ' + ', '.join(set_info['palette'][k] for k in ('primary', 'secondary', 'metal', 'glow')))
    return ' | '.join(bits)


TIER_SUMMARY = '\n'.join(f'- {t.title()}: {TIER[t]}' for t in TIER_ORDER)
RULES = '''
You are painting game art for my mobile fantasy game, Tap Guardians. I attached two reference images of
the main character, the Guardian: a young man with dark blue-black hair with glowing cyan streaks,
glowing cyan eyes, a purple coat and a long tattered purple cape, brown boots. Image 1 is his standing
pose. Image 2 is his four attack poses in a 2x2 grid.

Rules for every image in this chat:
- Style: exactly match the references. Painterly, high-detail dark fantasy, rich colour, soft rim light,
  light from the upper left, crisp readable shapes that still look good small on a phone.
- When the Guardian appears, keep him exactly the same person: same face, hair, eyes, build, pose,
  camera angle, size and position in the frame as the reference.
- Background: one perfectly flat solid colour as stated (no gradient, floor, shadow or vignette).
- No text, labels, numbers, logos, watermark or frame inside any image.
- Original designs only, not copied from any existing game.
- ONE image per reply, always at the full size stated. Never combine several images into a collage,
  preview grid or contact sheet, and never shrink an image to fit more in.
- Higher rarity must look clearly cooler. Rarity tiers:
''' + TIER_SUMMARY


def chunks(seq, n):
    return [seq[i:i + n] for i in range(0, len(seq), n)]


b: list[str] = []
a = b.append
a('# Tap Guardians gear art: batch prompts (about 10 pastes)\n')
a('Generated by `art-src/gear_art/make_prompts.py`. The one-prompt-per-piece version is `PROMPTS.md`.\n')
a('''
## How to use this

1. For each **Chat** below: open a **new** ChatGPT chat, attach both reference images
   (`guardian-reference-pose.png` and `guardian-reference-attacks.png`) and paste that chat's message.
2. ChatGPT makes the first image and writes its file name above it. Save it under that name.
3. Type **next** for the following image. Repeat until it says the list is done.
4. If it makes a mistake (his face changes, he holds a weapon in an armor picture, text appears, the
   background is not flat), type **redo** and say what was wrong.
5. If his face or style starts drifting before the list ends, start a new chat, paste the same
   message and add: "Start from [file name]".
6. Send me the images in batches. I cut the 6-item sheets apart myself.

Order: Chats 1 to 5 (Vault armor) make the biggest difference, so do those first.
''')

chat_no = 0
armor = [p for p in pieces if p[0] == 'armor' and p[2]['id'] not in DONE_ARMOR]
for group in chunks(armor, ARMOR_PER_CHAT):
    chat_no += 1
    lines = []
    n = 0
    for _, tier, item, set_info in group:
        pal = set_info.get('palette') if set_info else None
        bg = key_colour(pal, short(item, set_info, tier))
        name = f"armor-{item['id']}"
        n += 1
        lines.append(f"{n}. {name}.png  (background {bg}): the standing pose wearing {short(item, set_info, tier)}. "
                     f"Silhouette: {ARMOR_SHAPE[tier]}")
        n += 1
        lines.append(f"{n}. {name}-attacks.png  (background {bg}): the same armour in the four attack poses of image 2.")
    first, last = group[0][2]['name'], group[-1][2]['name']
    a(f'\n---\n\n## Chat {chat_no}: armor ({first} to {last}, {n} images)\n')
    a(block(RULES + f'''

In this chat you will paint {n} images, one per reply, in the order of the list below. Before each
image, write one line with its file name. Then stop and wait until I type "next".

Armour images: repaint the Guardian wearing the armour. It replaces his purple coat and covers chest,
shoulders, arms, waist and legs, with matching gauntlets, greaves, boots and a cape or tassets in the
same design, worn and fitted to his body. Bare head (no helmet, face and hair visible) and empty fists
(no weapon, no shield).
- Standing image: same pose and framing as reference image 1, full body, portrait 1024x1536.
- Attacks image: the same armoured Guardian in the four poses of reference image 2, same 2x2 layout
  (top-left wind-up, top-right strike, bottom-left impact, bottom-right recover), every figure fully
  inside its own quarter, square 1536x1536.

The list:
''' + '\n'.join(lines) + '''

Start now with image 1.
'''))

for slot, title in (('weapon', 'weapons'), ('helmet', 'helmets'), ('aura', 'auras'), ('attackEffect', 'attack trails')):
    items = [p for p in pieces if p[0] == slot]
    sheets = chunks(items, PER_SHEET)
    grid, size, how = SHEET_LAYOUT[slot]
    prefix = FILE_PREFIX[slot]
    for chat_sheets_i, chat_sheets in enumerate(chunks(list(enumerate(sheets, 1)), SHEETS_PER_CHAT)):
        chat_no += 1
        lines = []
        for sheet_no, sheet in chat_sheets:
            pal = next((si.get('palette') for _, _, _, si in sheet if si and si.get('palette')), None)
            bg = SHEET_BG[slot] or (MAGENTA if any(key_colour(si.get('palette') if si else None,
                                                             short(it, si, t)) == MAGENTA
                                                  for _, t, it, si in sheet) else GREEN)
            fname = f"sheet-{prefix}-{sheet_no:02d}.png"
            lines.append(f"\n{fname}  (background {bg}), in this order:")
            for k, (_, tier, item, set_info) in enumerate(sheet, 1):
                lines.append(f"  {k}. {short(item, set_info, tier)}")
        a(f'\n---\n\n## Chat {chat_no}: {title} ({len(chat_sheets)} images, {PER_SHEET} pieces each)\n')
        a(block(RULES + f'''

In this chat you will paint {len(chat_sheets)} sheet images, one per reply, in the order below. Before
each image, write one line with its file name. Then stop and wait until I type "next".

Every sheet: {size}, {grid}, one {('piece' if slot != 'helmet' else 'helmet')} per cell, filled row by
row from the top left in the listed order. {how}. Each piece centred in its own cell with clear empty
background between pieces; nothing crosses into another cell or touches the edge. No grid lines, no
borders, no text.
''' + '\n'.join(lines) + '''

Start now with the first sheet.
'''))

a(f'\n---\n\n{chat_no} chats in all.\n')
(HERE / 'BATCHES.md').write_text(''.join(b))
print('wrote', HERE / 'BATCHES.md', chat_no, 'chats')
