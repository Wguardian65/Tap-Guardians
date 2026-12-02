#!/usr/bin/env python3
"""Crop/fit a generated gear image onto a transparent PNG at the slot canvas size."""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image

SIZES = {
    "weapon": (180, 512),
    "helmet": (256, 256),
    "armor": (320, 360),
    "aura": (384, 384),
    "attackEffect": (128, 128),
}


def fit(src: Path, slot: str, dest: Path) -> None:
    tw, th = SIZES[slot]
    im = Image.open(src).convert("RGBA")
    # Drop near-black / checker backgrounds into alpha when mostly solid dark.
    pixels = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = pixels[x, y]
            if a < 8:
                continue
            # Checkerboard leftover or flat black UI backdrop.
            if r < 18 and g < 18 and b < 18:
                pixels[x, y] = (r, g, b, 0)
            elif abs(r - g) < 12 and abs(g - b) < 12 and 90 < r < 170 and ((x + y) // 8) % 2 == ((x // 8 + y // 8) % 2):
                # soft checker detection — leave if unsure
                pass

    # Trim empty borders.
    bbox = im.getbbox()
    if bbox:
        im = im.crop(bbox)

    # Fit inside target, preserving aspect, centered.
    iw, ih = im.size
    scale = min(tw / iw, th / ih) * (0.92 if slot != "weapon" else 0.96)
    nw, nh = max(1, int(iw * scale)), max(1, int(ih * scale))
    im = im.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    canvas.paste(im, ((tw - nw) // 2, (th - nh) // 2), im)
    dest.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(dest, "PNG")
    print(f"wrote {dest} ({tw}x{th})")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("src")
    p.add_argument("slot", choices=SIZES.keys())
    p.add_argument("dest")
    args = p.parse_args()
    fit(Path(args.src), args.slot, Path(args.dest))


if __name__ == "__main__":
    main()
