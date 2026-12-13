#!/usr/bin/env python3
"""Convert black-background painted FX into WebP with luminance-to-alpha."""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
FX = ROOT / 'public' / 'assets' / 'fx'


def luminance_to_alpha(
  im: Image.Image,
  *,
  force_white: bool,
  threshold: float,
  keep_color: bool,
) -> Image.Image:
  arr = np.array(im.convert('RGBA'), dtype=np.float32)
  rgb = arr[:, :, :3]
  lum = rgb.max(axis=2)
  alpha = np.clip((lum - threshold) / max(1.0, 255.0 - threshold), 0, 1) * 255.0
  alpha[lum < threshold] = 0
  # Soft fringe cleanup for small WebPs.
  alpha[alpha < 18] = 0
  if force_white and not keep_color:
    # Tintable sprites: keep RGB near-white so Phaser tint works.
    out = np.zeros_like(arr)
    out[:, :, 0] = 255
    out[:, :, 1] = 255
    out[:, :, 2] = 255
    out[:, :, 3] = alpha
  elif keep_color:
    out = arr.copy()
    # Boost faint pixels toward their hue while using luminance as alpha.
    scale = np.where(lum > 1, 255.0 / lum, 0)
    out[:, :, 0] = np.clip(rgb[:, :, 0] * scale, 0, 255)
    out[:, :, 1] = np.clip(rgb[:, :, 1] * scale, 0, 255)
    out[:, :, 2] = np.clip(rgb[:, :, 2] * scale, 0, 255)
    out[:, :, 3] = alpha
  else:
    out = arr.copy()
    out[:, :, 3] = alpha
  return Image.fromarray(out.astype(np.uint8))


def fit(im: Image.Image, size: tuple[int, int], pad_ratio: float = 0.04) -> Image.Image:
  arr = np.array(im)
  mask = arr[:, :, 3] > 12
  if not mask.any():
    raise SystemExit('no opaque pixels after keying')
  ys, xs = np.where(mask)
  y0, y1 = ys.min(), ys.max() + 1
  x0, x1 = xs.min(), xs.max() + 1
  cropped = im.crop((x0, y0, x1, y1))
  tw, th = size
  pad_x = int(tw * pad_ratio)
  pad_y = int(th * pad_ratio)
  box_w = max(1, tw - pad_x * 2)
  box_h = max(1, th - pad_y * 2)
  scale = min(box_w / cropped.size[0], box_h / cropped.size[1])
  nw = max(1, int(round(cropped.size[0] * scale)))
  nh = max(1, int(round(cropped.size[1] * scale)))
  resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
  canvas = Image.new('RGBA', size, (0, 0, 0, 0))
  canvas.paste(resized, ((tw - nw) // 2, (th - nh) // 2), resized)
  return canvas


def save_webp(im: Image.Image, dest: Path, quality: int, max_kb: int) -> None:
  dest.parent.mkdir(parents=True, exist_ok=True)
  max_bytes = max_kb * 1024
  q = quality
  while q >= 20:
    im.save(dest, 'WEBP', quality=q, method=6)
    if dest.stat().st_size <= max_bytes and dest.stat().st_size > 0:
      print(f'{dest.relative_to(ROOT)}  {dest.stat().st_size // 1024}KB  q={q}')
      return
    q -= 5
  raise SystemExit(f'could not fit {dest} under {max_kb}KB')


def update_manifest(rel_dir: str, key: str) -> None:
  folder = FX / rel_dir if rel_dir else FX
  man = folder / 'manifest.json'
  existing: list[str] = []
  if man.exists():
    try:
      data = json.loads(man.read_text())
      existing = [x for x in data.get('painted', []) if isinstance(x, str)]
    except Exception:
      existing = []
  alive = {p.stem for p in folder.glob('*.webp') if p.stat().st_size > 0}
  # Keys may be full texture names (fx-slash) while files are stem-named.
  merged = sorted((set(existing) | {key}) & (alive | {key}))
  # Keep only ids that have files (allow key without fx- prefix matching stem).
  keep = []
  for id_ in merged:
    stem = id_[3:] if id_.startswith('fx-') and not (folder / f'{id_}.webp').exists() else id_
    path = folder / f'{id_}.webp'
    alt = folder / f'{stem}.webp'
    if path.exists() or alt.exists():
      keep.append(id_)
  # Prefer listing the texture key as written.
  if key not in keep and (folder / f'{key}.webp').exists():
    keep.append(key)
  man.write_text(json.dumps({'painted': sorted(set(keep))}, indent=2) + '\n')


def main() -> int:
  ap = argparse.ArgumentParser()
  ap.add_argument('src')
  ap.add_argument('key', help='Texture key or file stem, e.g. fx-slash or steel-arc')
  ap.add_argument('--subdir', default='', help='Relative under public/assets/fx/')
  ap.add_argument('--size', type=int, nargs=2, required=True)
  ap.add_argument('--keep-color', action='store_true')
  ap.add_argument('--force-white', action='store_true', default=False)
  ap.add_argument('--threshold', type=float, default=18.0)
  ap.add_argument('--quality', type=int, default=85)
  ap.add_argument('--max-kb', type=int, default=60)
  args = ap.parse_args()

  src = Path(args.src)
  im = Image.open(src)
  rgba = luminance_to_alpha(
    im,
    force_white=args.force_white,
    threshold=args.threshold,
    keep_color=args.keep_color,
  )
  fitted = fit(rgba, (args.size[0], args.size[1]))
  dest = (FX / args.subdir / f'{args.key}.webp') if args.subdir else FX / f'{args.key}.webp'
  save_webp(fitted, dest, args.quality, args.max_kb)
  update_manifest(args.subdir, args.key)
  return 0


if __name__ == '__main__':
  raise SystemExit(main())
