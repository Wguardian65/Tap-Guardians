/**
 * The shareable run card: a 1080×1350 picture of a finished Rift run (stage, Guardian, boss grades, fusions and the
 * Boons that defined it) that the player can post or send. Drawn on a canvas; shared with the system share sheet
 * where the browser has one, otherwise downloaded.
 */
export interface RunCardData {
  title: string;
  stage: string;
  guardian: string;
  tags: string;
  grades: { name: string; grade: string }[];
  fusions: string[];
  boons: string[];
  time: string;
  date: string;
}

const W = 1080;
const H = 1350;
const GRADE_COLOR: Record<string, string> = { S: '#ffc24a', A: '#8f5dff', B: '#4fa3ff', C: '#8a8a8a' };

export function drawRunCard(d: RunCardData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');
  if (!g) return canvas;
  // Background: deep violet with a portal glow.
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#24103f');
  bg.addColorStop(1, '#0c0618');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, 330, 40, W / 2, 330, 420);
  glow.addColorStop(0, 'rgba(208,139,255,0.75)');
  glow.addColorStop(0.45, 'rgba(107,60,255,0.35)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(208,139,255,0.8)';
  g.lineWidth = 6;
  g.strokeRect(24, 24, W - 48, H - 48);

  const center = (text: string, y: number, font: string, color: string) => {
    g.font = font;
    g.fillStyle = color;
    g.textAlign = 'center';
    g.fillText(text, W / 2, y, W - 140);
  };
  center('TAP GUARDIANS · RIFT RUNS', 110, '700 34px Georgia, serif', '#d8c2ff');
  center(d.title, 200, '900 64px Georgia, serif', '#ffffff');
  center(d.stage, 360, '900 120px Georgia, serif', '#ffe7a8');
  center(d.guardian, 450, '700 46px Georgia, serif', '#f1e8ff');
  if (d.tags) center(d.tags, 510, '600 34px system-ui, sans-serif', '#9ff0c8');

  // Boss grades.
  const size = 74;
  const gap = 16;
  const n = Math.min(10, d.grades.length);
  let x = W / 2 - (n * size + (n - 1) * gap) / 2;
  for (const { grade } of d.grades.slice(0, 10)) {
    g.fillStyle = GRADE_COLOR[grade] ?? '#555';
    roundRect(g, x, 570, size, size, 14);
    g.fill();
    g.font = '900 44px Georgia, serif';
    g.fillStyle = grade === 'S' ? '#3a2400' : '#ffffff';
    g.textAlign = 'center';
    g.fillText(grade, x + size / 2, 622);
    x += size + gap;
  }
  if (!n) center('No Rift Bosses beaten yet', 620, '600 34px system-ui, sans-serif', '#b9a6d8');

  let y = 730;
  if (d.fusions.length) {
    center('FUSIONS', y, '700 30px system-ui, sans-serif', '#7dffc4');
    y += 50;
    for (const line of wrap(g, d.fusions.join(' · '), '600 36px system-ui, sans-serif', W - 180)) {
      center(line, y, '600 36px system-ui, sans-serif', '#c9ffe6');
      y += 48;
    }
    y += 20;
  }
  center('BOONS', y, '700 30px system-ui, sans-serif', '#d8c2ff');
  y += 50;
  for (const line of wrap(g, d.boons.join(' · '), '500 32px system-ui, sans-serif', W - 180).slice(0, 6)) {
    center(line, y, '500 32px system-ui, sans-serif', '#efe6ff');
    y += 44;
  }
  center(`${d.time} · ${d.date}`, H - 70, '600 30px system-ui, sans-serif', '#b9a6d8');
  return canvas;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function wrap(g: CanvasRenderingContext2D, text: string, font: string, width: number): string[] {
  g.font = font;
  const out: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > width && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** Shares the card with the system share sheet, or downloads it. Resolves to what happened. */
export async function shareRunCard(canvas: HTMLCanvasElement, name = 'rift-run.png'): Promise<'shared' | 'downloaded' | 'failed'> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return 'failed';
  const file = new File([blob], name, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (data: { files: File[] }) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: 'My Rift run' });
      return 'shared';
    } catch {
      /* cancelled: fall through to download */
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}
