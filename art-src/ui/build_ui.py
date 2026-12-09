"""Cuts the painted interface art in art-src/ui/incoming into game files under public/assets/ui.

Sheets are a fixed grid on a green screen (see the prompts in the 0.69.0 changelog entry); each cell is keyed,
trimmed and fitted into a square icon. The single pieces (health bar frame, stage badge, panel trim) are keyed
and trimmed, and the openings the game draws into are measured and printed for the stylesheet.

    python3 art-src/ui/build_ui.py
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / 'art-src' / 'gear_art'))
from build_armor import key_green_unmix  # noqa: E402

INCOMING = HERE / 'incoming'
OUT = ROOT / 'public' / 'assets' / 'ui'
ICON = 128

SHEETS = {
    'tabs-menu': (4, 3, ['tab-guardian', 'tab-companions', 'tab-equipment', 'tab-skills', 'tab-tower', 'menu-journal',
                         'menu-daily', 'menu-arcade', 'menu-shop', 'menu-ranks', 'menu-guilds', 'menu-settings']),
    'currencies': (3, 2, ['gold', 'crystal', 'key', 'sigil', 'mana', 'skill-point']),
    'abilities': (3, 2, ['ability-rally', 'ability-meteor', 'ability-spirits', 'ability-frenzy', 'ability-treasure', 'ability-titan']),
}


def trim(im: Image.Image, threshold: int = 24) -> Image.Image:
    a = im.split()[-1].point(lambda v: 255 if v > threshold else 0)
    box = a.getbbox()
    return im.crop(box) if box else im


def fit_square(im: Image.Image, size: int = ICON, margin: float = 0.04) -> Image.Image:
    side = max(im.width, im.height)
    pad = int(side * margin)
    canvas = Image.new('RGBA', (side + pad * 2, side + pad * 2), (0, 0, 0, 0))
    canvas.paste(im, ((canvas.width - im.width) // 2, (canvas.height - im.height) // 2), im)
    return canvas.resize((size, size), Image.LANCZOS)


def save(im: Image.Image, name: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    im.save(OUT / f'{name}.webp', 'WEBP', quality=88, alpha_quality=95, method=6)


def cut_sheet(sheet: str, cols: int, rows: int, names: list[str]) -> None:
    src = Image.open(INCOMING / f'{sheet}.png').convert('RGB')
    cw, ch = src.width / cols, src.height / rows
    for i, name in enumerate(names):
        c, r = i % cols, i // cols
        cell = src.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
        save(fit_square(trim(key_green_unmix(cell))), name)
    print(f'{sheet}: {len(names)} icons')


def opening_at(im: Image.Image, at: float) -> tuple[int, int, int, int]:
    """The see-through window enclosed by the frame, along the middle row and the column at `at` of the width (off the
    centre, where an ornament may hang into it)."""
    a = np.array(im.split()[-1]) > 40
    h, w = a.shape
    cy, cx = h // 2, int(w * at)
    row, col = a[cy], a[:, cx]
    left = cx
    while left > 0 and not row[left - 1]:
        left -= 1
    right = cx
    while right < w - 1 and not row[right + 1]:
        right += 1
    top = cy
    while top > 0 and not col[top - 1]:
        top -= 1
    bottom = cy
    while bottom < h - 1 and not col[bottom + 1]:
        bottom += 1
    return left, top, right + 1, bottom + 1


def main() -> None:
    for sheet, (cols, rows, names) in SHEETS.items():
        cut_sheet(sheet, cols, rows, names)

    bar = trim(key_green_unmix(Image.open(INCOMING / 'hp-bar.png')))
    bar = bar.resize((1024, round(bar.height * 1024 / bar.width)), Image.LANCZOS)
    l, t, r, b = opening_at(bar, 0.3)
    print(f'hp-frame {bar.size}: opening left {l / bar.width:.4f} right {1 - r / bar.width:.4f} top {t / bar.height:.4f} bottom {1 - b / bar.height:.4f}')

    # The bar is stretched to any width in the game, so it is cut into pieces: the two gem caps, a thin slice of the
    # plain rails to stretch between them, and the skull ornament that sits on top for boss fights.
    a = np.array(bar.split()[-1]) > 40
    h, w = a.shape
    rail = np.where(a[:, int(w * 0.3)])[0]
    rail_top = int(rail.min())
    caps_w = int(w * 0.147)
    save(bar.crop((0, 0, caps_w, h)), 'hp-cap-l')
    save(bar.crop((w - caps_w, 0, w, h)), 'hp-cap-r')
    save(bar.crop((int(w * 0.3), 0, int(w * 0.3) + 4, h)), 'hp-mid')
    above = a[: max(1, rail_top - 2), int(w * 0.3) : int(w * 0.7)]
    xs = np.where(above.any(0))[0] + int(w * 0.3)
    if len(xs):
        x0, x1 = int(xs.min()), int(xs.max()) + 1
        save(bar.crop((x0, 0, x1, rail_top + int((t - rail_top) * 0.6))), 'hp-skull')
        print(f'hp pieces: caps {caps_w}px of {w}, rails from {rail_top}, skull x {x0}-{x1} ({(x1 - x0) / w:.3f} of the width)')

    badge = trim(key_green_unmix(Image.open(INCOMING / 'stage-badge.png')))
    badge = badge.resize((256, round(badge.height * 256 / badge.width)), Image.LANCZOS)
    save(badge, 'stage-badge')
    print(f'stage-badge {badge.size}')

    trim_strip = trim(key_green_unmix(Image.open(INCOMING / 'panel-trim.png')))
    trim_strip = trim_strip.resize((1024, max(8, round(trim_strip.height * 1024 / trim_strip.width))), Image.LANCZOS)
    # Only the ornament in the middle is used; the gold line either side is drawn by the stylesheet at any width.
    cols = (np.array(trim_strip.split()[-1]) > 40).sum(0)
    tall = np.where(cols > cols.max() * 0.3)[0]
    gem = trim(trim_strip.crop((int(tall.min()), 0, int(tall.max()) + 1, trim_strip.height)))
    save(gem, 'panel-gem')
    print(f'panel-gem {gem.size}')


if __name__ == '__main__':
    main()
