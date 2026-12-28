import { METEOR_DASH, MeteorDash, type Faller } from '../../arcade/games';
import { h, icon, setClass, setText, type El } from '../dom';
import { loadPaintedArt, paintedUrl } from '../paintedArt';
import type { GameView, ViewContext } from './types';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface FloatLabel {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
}

const STARS = Array.from({ length: 46 }, (_, i) => ({
  x: ((i * 97) % 100) / 100,
  y: ((i * 53 + 17) % 100) / 100,
  r: 0.6 + ((i * 7) % 5) * 0.35,
  phase: i * 1.7,
}));

function rockShape(id: number): number[] {
  const points: number[] = [];
  for (let i = 0; i < 9; i++) points.push(0.78 + (((id * 31 + i * 17) % 100) / 100) * 0.38);
  return points;
}

/** Meteor Dash: slide a catcher along the bottom of a canvas to scoop gems and dodge rocks. */
export function buildMeteorDash(ctx: ViewContext): GameView {
  void loadPaintedArt();
  const round = new MeteorDash();
  const hearts: El[] = [];
  const heartRow = h('div', { class: 'md-hearts', 'data-testid': 'dash-hearts' });
  for (let i = 0; i < METEOR_DASH.lives; i++) {
    const heart = icon('heart', 'heart');
    hearts.push(heart);
    heartRow.append(heart);
  }
  const fallerImgs: Partial<Record<Faller['kind'], HTMLImageElement>> = {};
  const ensureFaller = (kind: Faller['kind']) => {
    const url = paintedUrl('arcade', `faller-${kind}`);
    if (!url) return null;
    let img = fallerImgs[kind];
    if (!img) {
      img = new Image();
      img.decoding = 'async';
      img.src = url;
      fallerImgs[kind] = img;
    }
    return img.complete && img.naturalWidth > 0 ? img : null;
  };
  const timeFill = h('span', { class: 'gr-time-fill' });
  const comboValue = h('b', {}, ['0']);
  const multValue = h('span', { class: 'gr-mult' }, ['x1']);
  const comboChip = h('div', { class: 'gr-combo gr-combo--idle', 'data-mult': '1' }, [h('span', {}, ['Combo ']), comboValue, multValue]);
  const clockText = h('span', { class: 'gr-clock' }, [`${METEOR_DASH.seconds}s`]);
  ctx.hud.append(h('div', { class: 'gr-time' }, [timeFill]), h('div', { class: 'gr-hud-row' }, [heartRow, comboChip, clockText]));

  const canvas = h('canvas', { class: 'md-canvas', 'data-testid': 'dash-canvas' }) as HTMLCanvasElement;
  const wrap = h('div', { class: 'md-field' }, [canvas]);
  ctx.stage.append(wrap);
  const g = canvas.getContext('2d');

  let width = 1;
  let height = 1;
  const resize = () => {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const rect = wrap.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    g?.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(wrap);

  const move = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    round.moveTo((e.clientX - rect.left) / rect.width);
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    move(e);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && e.buttons === 0) return;
    move(e);
  });

  let keyDir = 0;
  const keys = new Set<string>();
  const onKey = (e: KeyboardEvent, down: boolean) => {
    const k = e.key.toLowerCase();
    if (!['arrowleft', 'arrowright', 'a', 'd'].includes(k)) return;
    e.preventDefault();
    if (down) keys.add(k);
    else keys.delete(k);
    keyDir = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
  };
  const onDown = (e: KeyboardEvent) => onKey(e, true);
  const onUp = (e: KeyboardEvent) => onKey(e, false);
  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);

  const sparks: Spark[] = [];
  const labels: FloatLabel[] = [];
  let lastTime = performance.now();
  let hitFlash = 0;
  let lastCombo = 0;
  const rocks = new Map<number, number[]>();

  const burst = (x: number, y: number, color: string, count: number) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 0.25 + Math.random() * 0.45;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.15, life: 0.5 + Math.random() * 0.3, color });
    }
  };

  const drawItem = (item: Faller) => {
    if (!g) return;
    const cx = item.x * width;
    const cy = item.y * height;
    const r = item.radius * width;
    g.save();
    g.translate(cx, cy);
    const painted = ensureFaller(item.kind);
    if (painted) {
      const size = r * (item.kind === 'rock' ? 4.6 : 2.4);
      g.rotate(item.kind === 'rock' ? item.spin : item.kind === 'gold' ? 0 : Math.sin(item.spin) * 0.25);
      g.drawImage(painted, -size / 2, -size / 2, size, size);
      g.restore();
      return;
    }
    if (item.kind === 'rock') {
      const trail = g.createLinearGradient(0, -r * 4.2, 0, 0);
      trail.addColorStop(0, 'rgba(255,120,60,0)');
      trail.addColorStop(1, 'rgba(255,140,60,0.55)');
      g.fillStyle = trail;
      g.beginPath();
      g.moveTo(-r * 0.8, 0);
      g.lineTo(0, -r * 4.2);
      g.lineTo(r * 0.8, 0);
      g.closePath();
      g.fill();
      let shape = rocks.get(item.id);
      if (!shape) {
        shape = rockShape(item.id);
        rocks.set(item.id, shape);
      }
      g.rotate(item.spin);
      g.beginPath();
      shape.forEach((m, i) => {
        const a = (i / shape.length) * Math.PI * 2;
        const px = Math.cos(a) * r * m;
        const py = Math.sin(a) * r * m;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      });
      g.closePath();
      const body = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.2);
      body.addColorStop(0, '#9a6a52');
      body.addColorStop(1, '#3a241c');
      g.fillStyle = body;
      g.shadowColor = '#ff6a2c';
      g.shadowBlur = r * 0.9;
      g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = '#ff9a5c';
      g.lineWidth = 1.5;
      g.stroke();
    } else if (item.kind === 'gold') {
      const body = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      body.addColorStop(0, '#fff6cf');
      body.addColorStop(0.6, '#f2b632');
      body.addColorStop(1, '#8a5a08');
      g.shadowColor = '#f2b632';
      g.shadowBlur = r * 1.1;
      g.fillStyle = body;
      g.beginPath();
      g.ellipse(0, 0, r * Math.max(0.25, Math.abs(Math.cos(item.spin))), r, 0, 0, Math.PI * 2);
      g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = '#fff1b0';
      g.lineWidth = 1.5;
      g.stroke();
    } else {
      g.rotate(Math.sin(item.spin) * 0.25);
      g.shadowColor = '#7fe7ff';
      g.shadowBlur = r * 1.2;
      const body = g.createLinearGradient(-r, -r, r, r);
      body.addColorStop(0, '#eaffff');
      body.addColorStop(0.5, '#7fe7ff');
      body.addColorStop(1, '#1c6f8a');
      g.fillStyle = body;
      g.beginPath();
      g.moveTo(0, -r * 1.15);
      g.lineTo(r, -r * 0.2);
      g.lineTo(0, r * 1.15);
      g.lineTo(-r, -r * 0.2);
      g.closePath();
      g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = 'rgba(255,255,255,0.85)';
      g.lineWidth = 1.2;
      g.stroke();
      g.beginPath();
      g.moveTo(-r, -r * 0.2);
      g.lineTo(r, -r * 0.2);
      g.stroke();
    }
    g.restore();
  };

  const drawCatcher = (time: number) => {
    if (!g) return;
    const cx = round.playerX * width;
    const cy = METEOR_DASH.catcherY * height;
    const half = METEOR_DASH.catcherHalfWidth * width;
    if (round.invulnerable > 0 && Math.floor(time / 90) % 2 === 0) g.globalAlpha = 0.35;
    g.save();
    g.translate(cx, cy);
    g.shadowColor = '#7fe7ff';
    g.shadowBlur = half * 0.5;
    // A gilded bowl of dark violet glass with a gem set in the front.
    const rim = -half * 0.28;
    const body = g.createLinearGradient(0, rim, 0, half * 0.55);
    body.addColorStop(0, '#8f6be0');
    body.addColorStop(0.55, '#4b2f91');
    body.addColorStop(1, '#24133f');
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(-half, rim);
    g.quadraticCurveTo(-half * 0.9, half * 0.55, 0, half * 0.55);
    g.quadraticCurveTo(half * 0.9, half * 0.55, half, rim);
    g.closePath();
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = '#c98a24';
    g.lineWidth = 2;
    g.stroke();
    const gold = g.createLinearGradient(-half, 0, half, 0);
    gold.addColorStop(0, '#b87416');
    gold.addColorStop(0.5, '#ffe9a6');
    gold.addColorStop(1, '#b87416');
    g.fillStyle = gold;
    g.beginPath();
    g.ellipse(0, rim, half * 1.04, half * 0.13, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1a0d30';
    g.beginPath();
    g.ellipse(0, rim, half * 0.88, half * 0.06, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#7fe7ff';
    g.beginPath();
    g.moveTo(0, -half * 0.04);
    g.lineTo(half * 0.14, half * 0.14);
    g.lineTo(0, half * 0.32);
    g.lineTo(-half * 0.14, half * 0.14);
    g.closePath();
    g.fill();
    g.restore();
    g.globalAlpha = 1;
  };

  const draw = (time: number, dt: number) => {
    if (!g) return;
    const bg = g.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#0d0820');
    bg.addColorStop(0.65, '#241340');
    bg.addColorStop(1, '#3b1c44');
    g.fillStyle = bg;
    g.fillRect(0, 0, width, height);
    for (const s of STARS) {
      g.globalAlpha = 0.35 + 0.35 * Math.sin(time / 600 + s.phase);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    const horizon = g.createLinearGradient(0, height * 0.93, 0, height);
    horizon.addColorStop(0, 'rgba(127,231,255,0.0)');
    horizon.addColorStop(1, 'rgba(127,231,255,0.28)');
    g.fillStyle = horizon;
    g.fillRect(0, height * 0.93, width, height * 0.07);

    for (const item of round.items) drawItem(item);
    drawCatcher(time);

    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 0.9 * dt;
      s.life -= dt;
      g.globalAlpha = Math.max(0, s.life * 1.6);
      g.fillStyle = s.color;
      g.beginPath();
      g.arc(s.x * width, s.y * height, 2.4, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].life <= 0) sparks.splice(i, 1);

    g.font = `700 ${Math.round(width * 0.052)}px "Lilita One", sans-serif`;
    g.textAlign = 'center';
    for (const l of labels) {
      l.age += dt;
      g.globalAlpha = Math.max(0, 1 - l.age / 0.8);
      g.fillStyle = l.color;
      g.fillText(l.text, l.x * width, l.y * height - l.age * 60);
    }
    g.globalAlpha = 1;
    for (let i = labels.length - 1; i >= 0; i--) if (labels[i].age > 0.8) labels.splice(i, 1);

    if (hitFlash > 0) {
      g.fillStyle = `rgba(255, 60, 60, ${hitFlash * 0.45})`;
      g.fillRect(0, 0, width, height);
      hitFlash = Math.max(0, hitFlash - dt * 2.4);
    }
  };

  return {
    round,
    update() {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (keyDir !== 0 && !round.done) round.moveTo(round.targetX + keyDir * METEOR_DASH.catcherSpeed * dt * 1.1);

      for (const ev of round.drainEvents()) {
        if (ev.type === 'collect') {
          ctx.audio.play(ev.kind === 'gold' ? 'crit' : 'coin');
          burst(ev.x, METEOR_DASH.catcherY, ev.kind === 'gold' ? '#f2b632' : '#7fe7ff', ev.kind === 'gold' ? 12 : 8);
          labels.push({ x: ev.x, y: METEOR_DASH.catcherY - 0.05, text: `+${ev.points}`, color: ev.kind === 'gold' ? '#ffe08a' : '#d8f8ff', age: 0 });
        } else if (ev.type === 'hit') {
          ctx.audio.play('denied');
          burst(ev.x, METEOR_DASH.catcherY, '#ff7a3c', 16);
          hitFlash = 1;
          setClass(wrap, 'md-field--shake', false);
          void wrap.offsetWidth;
          setClass(wrap, 'md-field--shake', true);
        }
      }
      draw(now, dt);

      hearts.forEach((heart, i) => setClass(heart, 'heart--lost', i >= round.lives));
      timeFill.style.transform = `scaleX(${Math.max(0, round.timeLeft / METEOR_DASH.seconds)})`;
      setText(clockText, `${Math.ceil(round.timeLeft)}s`);
      setText(comboValue, String(round.combo));
      setText(multValue, `x${round.multiplier}`);
      comboChip.dataset.mult = String(round.multiplier);
      setClass(comboChip, 'gr-combo--idle', round.combo === 0);
      if (round.combo > lastCombo) {
        setClass(comboChip, 'gr-combo--bump', false);
        void comboChip.offsetWidth;
        setClass(comboChip, 'gr-combo--bump', true);
      }
      lastCombo = round.combo;
      if (rocks.size > 40) for (const id of rocks.keys()) if (!round.items.some((i) => i.id === id)) rocks.delete(id);
    },
    detail() {
      return [`Best combo ${round.bestCombo}`, `${round.caught} caught, ${METEOR_DASH.lives - round.lives} hit`];
    },
    destroy() {
      observer.disconnect();
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    },
  };
}
