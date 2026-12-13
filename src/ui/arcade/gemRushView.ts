import { ORB_RUSH, OrbRush, type Orb, type OrbKind } from '../../arcade/games';
import { h, setClass, setText, type El } from '../dom';
import { fillArtSlot, loadPaintedArt, onPaintedArtReady } from '../paintedArt';
import type { GameView, ViewContext } from './types';

const GLYPHS: Record<OrbKind, string> = {
  gem: '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,4 27,13 16,28 5,13" class="g-fill"/><polyline points="5,13 27,13 M11,13 16,4 21,13 16,28 11,13" class="g-line"/></svg>',
  gold: '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,3 19.5,11.5 28.5,12.2 21.6,18 23.8,27 16,22.2 8.2,27 10.4,18 3.5,12.2 12.5,11.5" class="g-fill"/></svg>',
  bomb: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="15" cy="19" r="9" class="g-fill"/><path d="M20 11 L24 6 M24 6 l-3 -1 M24 6 l1 3 M22 4 l2 -2" class="g-line"/><circle cx="12" cy="16" r="2.4" class="g-shine"/></svg>',
  time: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" class="g-fill"/><path d="M16 9 V16 L21 19" class="g-line"/></svg>',
};

const LABELS: Record<OrbKind, string> = { gem: 'Gem', gold: 'Golden gem', bomb: 'Bomb', time: 'Clock' };

/** Gem Rush: pop gems before they fade, chain a combo, grab clocks, avoid bombs. */
export function buildGemRush(ctx: ViewContext): GameView {
  void loadPaintedArt();
  const round = new OrbRush();
  const nodes = new Map<number, HTMLButtonElement>();
  const glyphs = new Map<number, El>();

  const timeFill = h('span', { class: 'gr-time-fill' });
  const timeBar = h('div', { class: 'gr-time', 'data-testid': 'orb-timer' }, [timeFill]);
  const comboValue = h('b', { 'data-testid': 'orb-combo' }, ['0']);
  const multValue = h('span', { class: 'gr-mult' }, ['x1']);
  const comboChip = h('div', { class: 'gr-combo', 'data-mult': '1' }, [h('span', {}, ['Combo ']), comboValue, multValue]);
  const clockText = h('span', { class: 'gr-clock' }, [`${ORB_RUSH.seconds}s`]);
  ctx.hud.append(timeBar, h('div', { class: 'gr-hud-row' }, [comboChip, clockText]));

  const flash = h('div', { class: 'gr-flash' });
  const field = h('div', { class: 'gr-field', 'data-testid': 'orb-field' }, [flash]);
  ctx.stage.append(field);

  let lastCombo = 0;
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  const burst = (x: number, y: number, kind: OrbKind | 'fade') => {
    const el = h('div', { class: `gr-burst gr-burst--${kind}`, style: `left:${x * 100}%;top:${y * 100}%` });
    for (let i = 0; i < 8; i++) el.append(h('i', { style: `--a:${i * 45 + 12}deg` }));
    field.append(el);
    later(() => el.remove(), 520);
  };

  const floatText = (x: number, y: number, text: string, tone: string) => {
    const el = h('span', { class: `gr-float gr-float--${tone}`, style: `left:${x * 100}%;top:${y * 100}%` }, [text]);
    field.append(el);
    later(() => el.remove(), 750);
  };

  field.addEventListener('pointerdown', (e) => {
    const btn = (e.target as El).closest<HTMLButtonElement>('button[data-orb]');
    if (!btn) return;
    e.preventDefault();
    const id = Number(btn.dataset.orb);
    const orb = round.orbs.find((o) => o.id === id);
    const result = round.tap(id);
    if (!result || !orb) return;
    btn.remove();
    nodes.delete(id);
    burst(orb.x, orb.y, orb.kind);
    if (result.kind === 'bomb') {
      ctx.audio.play('denied');
      floatText(orb.x, orb.y, `-${-result.points}`, 'bad');
      setClass(field, 'gr-field--shake', false);
      void field.offsetWidth;
      setClass(field, 'gr-field--shake', true);
      setClass(flash, 'gr-flash--on', false);
      void flash.offsetWidth;
      setClass(flash, 'gr-flash--on', true);
      return;
    }
    ctx.audio.play(result.kind === 'gold' ? 'crit' : result.kind === 'time' ? 'discovery' : 'coin');
    const label = result.kind === 'time' ? `+${ORB_RUSH.timeBonus}s` : `+${result.points}`;
    floatText(orb.x, orb.y, label, result.kind === 'gold' ? 'gold' : result.kind === 'time' ? 'time' : 'gem');
  });

  const sync = (orb: Orb) => {
    let node = nodes.get(orb.id);
    if (!node) {
      const glyph = h('span', { class: 'gr-glyph', html: GLYPHS[orb.kind] });
      fillArtSlot(glyph, 'arcade', `orb-${orb.kind}`, GLYPHS[orb.kind]);
      node = h(
        'button',
        { class: `gr-orb gr-orb--${orb.kind}`, type: 'button', 'data-orb': String(orb.id), 'data-kind': orb.kind, 'aria-label': LABELS[orb.kind], style: `left:${orb.x * 100}%;top:${orb.y * 100}%` },
        [
          h('span', { class: 'gr-ring', html: '<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20" pathLength="100"/></svg>' }),
          glyph,
        ],
      ) as HTMLButtonElement;
      nodes.set(orb.id, node);
      glyphs.set(orb.id, glyph);
      field.append(node);
    }
    const glyph = glyphs.get(orb.id);
    if (glyph) fillArtSlot(glyph, 'arcade', `orb-${orb.kind}`, GLYPHS[orb.kind]);
    const life = Math.max(0, orb.life / orb.maxLife);
    node.style.setProperty('--life', life.toFixed(3));
    setClass(node, 'gr-orb--fading', life < 0.3);
  };
  onPaintedArtReady(() => {
    for (const orb of round.orbs) {
      const glyph = glyphs.get(orb.id);
      if (glyph) fillArtSlot(glyph, 'arcade', `orb-${orb.kind}`, GLYPHS[orb.kind]);
    }
  });

  return {
    round,
    update() {
      const alive = new Set<number>();
      for (const orb of round.orbs) {
        alive.add(orb.id);
        sync(orb);
      }
      for (const [id, node] of nodes) {
        if (!alive.has(id)) {
          node.remove();
          nodes.delete(id);
        }
      }
      for (const gone of round.drainExpired()) burst(gone.x, gone.y, 'fade');
      timeFill.style.transform = `scaleX(${Math.max(0, round.timeLeft / ORB_RUSH.seconds)})`;
      setText(clockText, `${Math.ceil(round.timeLeft)}s`);
      setText(comboValue, String(round.combo));
      const mult = round.multiplier;
      setText(multValue, `x${mult}`);
      comboChip.dataset.mult = String(mult);
      if (round.combo > lastCombo) {
        setClass(comboChip, 'gr-combo--bump', false);
        void comboChip.offsetWidth;
        setClass(comboChip, 'gr-combo--bump', true);
      }
      setClass(comboChip, 'gr-combo--idle', round.combo === 0);
      lastCombo = round.combo;
    },
    detail() {
      return [`Best combo ${round.bestCombo}`, `${round.popped} popped, ${round.missed} missed`];
    },
    destroy() {
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
    },
  };
}
