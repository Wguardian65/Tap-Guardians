import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(process.cwd(), 'public', 'assets');
const MAX_BYTES = 2 * 1024 * 1024;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

function pngChunks(buf: Buffer): string[] {
  const names: string[] = [];
  let pos = 8;
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    names.push(buf.toString('ascii', pos + 4, pos + 8));
    pos += 12 + len;
  }
  return names;
}

describe('shipped image assets', () => {
  const files = walk(ROOT).filter((f) => /\.(png|jpe?g)$/i.test(f));

  it('finds the shipped images', () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it('keeps every image under the size cap', () => {
    const big = files.filter((f) => statSync(f).size > MAX_BYTES);
    expect(big).toEqual([]);
  });

  it('PNGs are valid and carry only pixel data, with no embedded text or metadata', () => {
    const bad: string[] = [];
    for (const f of files.filter((p) => p.toLowerCase().endsWith('.png'))) {
      const buf = readFileSync(f);
      if (buf.toString('hex', 0, 8) !== '89504e470d0a1a0a') { bad.push(`${f}: bad signature`); continue; }
      const extra = pngChunks(buf).filter((c) => ['tEXt', 'zTXt', 'iTXt', 'eXIf'].includes(c));
      if (extra.length) bad.push(`${f}: ${extra.join(',')}`);
    }
    expect(bad).toEqual([]);
  });

  it('JPEGs are valid and carry no EXIF or comment segments', () => {
    const bad: string[] = [];
    for (const f of files.filter((p) => /\.jpe?g$/i.test(p))) {
      const buf = readFileSync(f);
      if (buf[0] !== 0xff || buf[1] !== 0xd8) { bad.push(`${f}: bad signature`); continue; }
      let pos = 2;
      while (pos + 4 <= buf.length && buf[pos] === 0xff) {
        const marker = buf[pos + 1];
        if (marker === 0xda) break;
        if (marker === 0xfe || marker === 0xe1) bad.push(`${f}: segment 0x${marker.toString(16)}`);
        pos += 2 + buf.readUInt16BE(pos + 2);
      }
    }
    expect(bad).toEqual([]);
  });
});
