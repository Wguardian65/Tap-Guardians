#!/usr/bin/env python3
"""Chroma-key near-black backgrounds and write WebP icons under public/assets/ui/."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
UI = ROOT / 'public' / 'assets' / 'ui'


def key_to_rgba(im: Image.Image, threshold: float = 20.0) -> Image.Image:
  arr = np.array(im.convert('RGBA'), dtype=np.float32)
  rgb = arr[:, :, :3]
  lum = rgb.mean(axis=2)
  alpha = np.clip((lum - threshold) / 20.0, 0, 1) * 255.0
  near_black = (rgb.max(axis=2) < threshold + 10) & (lum < threshold + 8)
  alpha[near_black] = 0
  alpha[alpha < 28] = 0
  arr[:, :, 3] = alpha
  return Image.fromarray(arr.astype(np.uint8))


def crop_pad(im: Image.Image, pad: int = 8) -> Image.Image:
  arr = np.array(im)
  mask = arr[:, :, 3] > 12
  if not mask.any():
    raise SystemExit('no opaque pixels after keying')
  ys, xs = np.where(mask)
  y0, y1 = max(0, ys.min() - pad), min(arr.shape[0], ys.max() + pad)
  x0, x1 = max(0, xs.min() - pad), min(arr.shape[1], xs.max() + pad)
  cropped = im.crop((x0, y0, x1, y1))
  side = max(cropped.size)
  canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
  canvas.paste(cropped, ((side - cropped.size[0]) // 2, (side - cropped.size[1]) // 2), cropped)
  return canvas


def save_icon(im: Image.Image, dest: Path, size: tuple[int, int], quality: int, max_kb: int) -> None:
  dest.parent.mkdir(parents=True, exist_ok=True)
  max_bytes = max_kb * 1024
  for thumb in (size[0] - 32, size[0] - 80, 400, 360, 300, 256):
    work = im.copy()
    # Drop soft alpha fringe that bloats WebP
    arr = np.array(work)
    alpha = arr[:, :, 3]
    alpha[alpha < 48] = 0
    arr[:, :, 3] = alpha
    work = Image.fromarray(arr)
    work.thumbnail((thumb, thumb), Image.Resampling.LANCZOS)
    canvas = Image.new('RGBA', size, (0, 0, 0, 0))
    canvas.paste(work, ((size[0] - work.size[0]) // 2, (size[1] - work.size[1]) // 2), work)
    q = quality
    while q >= 20:
      canvas.save(dest, 'WEBP', quality=q, method=6)
      if dest.stat().st_size <= max_bytes and dest.stat().st_size > 0:
        try:
          label = dest.resolve().relative_to(ROOT)
        except Exception:
          label = dest
        print(f'{label}  {dest.stat().st_size // 1024}KB  q={q} thumb={thumb}')
        return
      q -= 5
  raise SystemExit(f'could not fit {dest} under {max_kb}KB')


def update_manifest(group: str, ids: list[str]) -> None:
  man = UI / group / 'manifest.json'
  existing: list[str] = []
  if man.exists():
    try:
      data = json.loads(man.read_text())
      existing = [x for x in data.get('painted', []) if isinstance(x, str)]
    except Exception:
      existing = []
  # drop ids whose files are missing/empty
  folder = UI / group
  alive = {p.stem for p in folder.glob('*.webp') if p.stat().st_size > 0}
  merged = sorted((set(existing) | set(ids)) & alive)
  man.write_text(json.dumps({'painted': merged}, indent=2) + '\n')


def main() -> int:
  ap = argparse.ArgumentParser()
  ap.add_argument('src')
  ap.add_argument('group')
  ap.add_argument('id')
  ap.add_argument('--size', type=int, nargs=2, default=[512, 512])
  ap.add_argument('--opaque', action='store_true')
  ap.add_argument('--threshold', type=float, default=20.0)
  ap.add_argument('--quality', type=int, default=85)
  ap.add_argument('--max-kb', type=int, default=70)
  args = ap.parse_args()
  src = Path(args.src)
  im = Image.open(src)
  dest = UI / args.group / f'{args.id}.webp'
  if args.opaque:
    out = im.convert('RGB').resize(tuple(args.size), Image.Resampling.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    q = args.quality
    while q >= 40:
      out.save(dest, 'WEBP', quality=q, method=6)
      if dest.stat().st_size <= args.max_kb * 1024:
        break
      q -= 5
    print(f'{dest.relative_to(ROOT)}  {dest.stat().st_size // 1024}KB  q={q}')
  else:
    rgba = key_to_rgba(im, args.threshold)
    rgba = crop_pad(rgba)
    save_icon(rgba, dest, tuple(args.size), args.quality, args.max_kb)
  update_manifest(args.group, [args.id])
  return 0


if __name__ == '__main__':
  sys.exit(main())
