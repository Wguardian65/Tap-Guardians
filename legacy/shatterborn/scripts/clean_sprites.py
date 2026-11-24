#!/usr/bin/env python3
"""Chroma-key studio backgrounds; keep fully opaque creature bodies (no holes)."""
from __future__ import annotations

from collections import deque
from pathlib import Path

from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1] / 'assets'
ART = Path('/opt/cursor/artifacts/assets')


def is_magenta(px):
    r, g, b = px[:3]
    return r > 110 and b > 110 and r >= g + 40 and b >= g + 40 and (r + b) / 2 > g + 50


def is_green(px):
    r, g, b = px[:3]
    return g > 110 and g >= r + 40 and g >= b + 40


def fill_internal_holes(mask_img: Image.Image) -> Image.Image:
    """Transparent regions not reachable from the edges become opaque (body holes)."""
    w, h = mask_img.size
    mp = mask_img.load()
    visited = [[False] * w for _ in range(h)]
    q = deque()
    for x in range(w):
        q.append((x, 0))
        q.append((x, h - 1))
    for y in range(h):
        q.append((0, y))
        q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        if not (0 <= x < w and 0 <= y < h) or visited[y][x]:
            continue
        visited[y][x] = True
        if mp[x, y] > 0:
            continue
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])
    for y in range(h):
        for x in range(w):
            if mp[x, y] == 0 and not visited[y][x]:
                mp[x, y] = 255
    return mask_img


def clean(path: Path, out: Path, key: str = 'auto', max_side=512):
    im = Image.open(path).convert('RGBA')
    w, h = im.size
    pix = im.load()
    c0 = pix[1, 1]
    if key == 'auto':
        key = 'magenta' if is_magenta(c0) else 'green'
    keyfn = is_magenta if key == 'magenta' else is_green

    visited = [[False] * w for _ in range(h)]
    q = deque()
    bgm = [[False] * w for _ in range(h)]
    for x in range(w):
        q.append((x, 0))
        q.append((x, h - 1))
    for y in range(h):
        q.append((0, y))
        q.append((w - 1, y))
    while q:
        x, y = q.popleft()
        if not (0 <= x < w and 0 <= y < h) or visited[y][x]:
            continue
        visited[y][x] = True
        if not keyfn(pix[x, y]):
            continue
        bgm[y][x] = True
        q.extend([(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)])

    mask = Image.new('L', (w, h), 0)
    mp = mask.load()
    for y in range(h):
        for x in range(w):
            if not bgm[y][x]:
                mp[x, y] = 255
    mask = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    fill_internal_holes(mask)
    mp = mask.load()

    out_im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    op = out_im.load()
    for y in range(h):
        for x in range(w):
            if mp[x, y] < 128:
                continue
            r, g, b, _a = pix[x, y]
            if keyfn((r, g, b)):
                found = None
                for rad in range(1, 12):
                    for dy in range(-rad, rad + 1):
                        for dx in range(-rad, rad + 1):
                            xx, yy = x + dx, y + dy
                            if 0 <= xx < w and 0 <= yy < h and not keyfn(pix[xx, yy]):
                                found = pix[xx, yy][:3]
                                break
                        if found:
                            break
                    if found:
                        break
                if not found:
                    continue
                r, g, b = found
            elif key == 'green' and g > r + 15 and g > b + 15:
                g = min(g, max(r, b) + 8)
            elif key == 'magenta' and r > g + 20 and b > g + 20:
                over = min(r, b) - g
                r = max(0, r - over // 2)
                b = max(0, b - over // 2)
            op[x, y] = (r, g, b, 255)

    bbox = out_im.getbbox()
    if bbox:
        l, t, r, b = bbox
        pad = 8
        out_im = out_im.crop((
            max(0, l - pad), max(0, t - pad),
            min(w, r + pad), min(h, b + pad),
        ))

    out_im.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    px = out_im.load()
    ww, hh = out_im.size
    for y in range(hh):
        for x in range(ww):
            r, g, b, a = px[x, y]
            px[x, y] = (r, g, b, 0 if a < 90 else 255)

    mask2 = out_im.getchannel('A')
    fill_internal_holes(mask2)
    px = out_im.load()
    mp = mask2.load()
    for y in range(hh):
        for x in range(ww):
            r, g, b, a = px[x, y]
            if mp[x, y] >= 128:
                if a == 0:
                    for rad in range(1, 8):
                        done = False
                        for dy in range(-rad, rad + 1):
                            for dx in range(-rad, rad + 1):
                                xx, yy = x + dx, y + dy
                                if 0 <= xx < ww and 0 <= yy < hh and px[xx, yy][3] == 255:
                                    rr, gg, bb, _ = px[xx, yy]
                                    px[x, y] = (rr, gg, bb, 255)
                                    done = True
                                    break
                            if done:
                                break
                        if done:
                            break
                else:
                    px[x, y] = (r, g, b, 255)
            else:
                px[x, y] = (r, g, b, 0)

    out.parent.mkdir(parents=True, exist_ok=True)
    out_im.save(out, 'PNG', optimize=True)
    return out_im, key


FIX_MAP = [
    ('chroma-slime-magenta.jpg', ROOT / 'monsters' / 'slime.png', 'magenta'),
    ('chroma-spider-magenta.jpg', ROOT / 'monsters' / 'spider.png', 'magenta'),
    ('chroma-player.jpg', ROOT / 'characters' / 'player.png', 'green'),
    ('chroma-crawler.jpg', ROOT / 'monsters' / 'crawler.png', 'green'),
    ('chroma-wolf.jpg', ROOT / 'monsters' / 'wolf.png', 'green'),
    ('chroma-stalker.jpg', ROOT / 'monsters' / 'stalker.png', 'green'),
    ('chroma-skeleton.jpg', ROOT / 'monsters' / 'skeleton.png', 'green'),
    ('chroma-frost-wolf.jpg', ROOT / 'monsters' / 'frost_wolf.png', 'green'),
    ('chroma-ash-imp.jpg', ROOT / 'monsters' / 'ash_imp.png', 'green'),
    ('chroma-boss.jpg', ROOT / 'bosses' / 'crystal-titan.png', 'green'),
]


def copy_backgrounds():
    dest = ROOT / 'backgrounds'
    dest.mkdir(parents=True, exist_ok=True)
    for name in [
        'bg-frost.jpg', 'bg-infernal.jpg', 'bg-cursed.jpg',
        'bg-toxic.jpg', 'bg-celestial.jpg', 'bg-throne.jpg',
    ]:
        src = ART / name
        if src.exists():
            (dest / name).write_bytes(src.read_bytes())
            print('bg', name)


def main():
    copy_backgrounds()
    for name, dest, key in FIX_MAP:
        src = ART / name
        if not src.exists():
            print('missing', name)
            continue
        im, mode = clean(src, dest, key=key)
        data = list(im.getchannel('A').get_flattened_data())
        cov = data.count(255) / len(data)
        semi = sum(1 for v in data if 0 < v < 255)
        print(f'sprite {name} [{mode}] -> {dest.relative_to(ROOT)} size={im.size} cov={cov:.3f} semi={semi}')


if __name__ == '__main__':
    main()
