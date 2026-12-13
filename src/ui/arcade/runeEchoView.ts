import { RUNE_ECHO, RuneEcho } from '../../arcade/games';
import { h, icon, setClass, setText, type El } from '../dom';
import { fillArtSlot, loadPaintedArt, onPaintedArtReady } from '../paintedArt';
import type { GameView, ViewContext } from './types';

const SHAPES = [
  '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,4 29,27 3,27"/></svg>',
  '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11"/></svg>',
  '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="6" width="20" height="20" rx="2"/></svg>',
  '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,3 29,16 16,29 3,16"/></svg>',
];
const RUNE_IDS = ['ember', 'moss', 'tide', 'sun'] as const;
const NAMES = ['Ember', 'Moss', 'Tide', 'Sun'];
/** Keyboard order matches the board: top, right, bottom, left. */
const KEYS: Record<string, number> = { arrowup: 0, arrowright: 1, arrowdown: 2, arrowleft: 3, '1': 0, '2': 1, '3': 2, '4': 3 };

/** Rune Echo: four glowing runes on a ring. Watch the pattern, repeat it, and keep your hearts. */
export function buildRuneEcho(ctx: ViewContext): GameView {
  void loadPaintedArt();
  const round = new RuneEcho();
  const hearts: El[] = [];
  const heartRow = h('div', { class: 'md-hearts', 'data-testid': 'rune-hearts' });
  for (let i = 0; i < RUNE_ECHO.lives; i++) {
    const heart = icon('heart', 'heart');
    hearts.push(heart);
    heartRow.append(heart);
  }
  const roundText = h('span', { class: 'gr-clock', 'data-testid': 'rune-round' });
  ctx.hud.append(h('div', { class: 'gr-hud-row' }, [heartRow, roundText]));

  const status = h('p', { class: 'rune-status', 'data-testid': 'rune-status' });
  const count = h('b', { class: 'rune-count' });
  const core = h('div', { class: 'rune-core' }, [count, status]);
  const buttons: HTMLButtonElement[] = [];
  const ring = h('div', { class: 'rune-ring' }, [core]);
  for (let i = 0; i < RUNE_ECHO.runes; i++) {
    const b = h(
      'button',
      { class: `rune rune--${i}`, type: 'button', 'data-rune': String(i), 'data-testid': `rune-${i}`, 'aria-label': `${NAMES[i]} rune` },
    ) as HTMLButtonElement;
    fillArtSlot(b, 'arcade', `rune-${RUNE_IDS[i]}`, SHAPES[i]!);
    buttons.push(b);
    ring.append(b);
  }
  onPaintedArtReady(() => {
    buttons.forEach((b, i) => fillArtSlot(b, 'arcade', `rune-${RUNE_IDS[i]}`, SHAPES[i]!));
  });
  const pips = h('div', { class: 'rune-pips', 'data-testid': 'rune-pips' });
  const board = h('div', { class: 'rune-board' }, [ring, pips]);
  ctx.stage.append(board);

  const timers = new Set<number>();
  const pulse = (el: El, cls: string, ms: number) => {
    setClass(el, cls, false);
    void el.offsetWidth;
    setClass(el, cls, true);
    const id = window.setTimeout(() => {
      timers.delete(id);
      setClass(el, cls, false);
    }, ms);
    timers.add(id);
  };

  const press = (rune: number) => {
    const before = round.roundsCompleted;
    const ok = round.press(rune);
    if (ok === null) return;
    if (ok) {
      ctx.audio.play(round.roundsCompleted > before ? 'discovery' : 'ui');
      pulse(buttons[rune], 'rune--pressed', 220);
    } else {
      ctx.audio.play('denied');
      replaying = true;
      pulse(buttons[rune], 'rune--wrong', 420);
      pulse(board, 'rune-board--shake', 400);
    }
  };

  ring.addEventListener('pointerdown', (e) => {
    const btn = (e.target as El).closest<HTMLButtonElement>('button[data-rune]');
    if (!btn) return;
    e.preventDefault();
    press(Number(btn.dataset.rune));
  });
  const onKey = (e: KeyboardEvent) => {
    const rune = KEYS[e.key.toLowerCase()];
    if (rune === undefined || e.repeat) return;
    e.preventDefault();
    press(rune);
  };
  window.addEventListener('keydown', onKey);

  let lastLit = -1;
  let pipCount = 0;
  let replaying = false;

  return {
    round,
    update() {
      if (round.phase === 'input') replaying = false;
      if (round.lit !== lastLit) {
        if (round.lit >= 0) ctx.audio.play('ui');
        lastLit = round.lit;
      }
      buttons.forEach((b, i) => setClass(b, 'rune--lit', round.lit === i));
      setClass(ring, 'rune-ring--locked', round.phase !== 'input');
      setClass(ring, 'rune-ring--input', round.phase === 'input');
      hearts.forEach((heart, i) => setClass(heart, 'heart--lost', i >= round.lives));
      setText(roundText, `Round ${Math.min(round.round, RUNE_ECHO.maxRounds)} of ${RUNE_ECHO.maxRounds}`);
      setText(count, String(round.roundLength));
      setText(
        status,
        round.phase === 'input'
          ? 'Your turn'
          : round.phase === 'done'
            ? round.failed
              ? 'Out of hearts'
              : round.roundsCompleted >= RUNE_ECHO.maxRounds
                ? 'Perfect memory'
                : 'Finished'
            : replaying
              ? 'Watch again'
              : 'Watch closely',
      );
      if (pipCount !== round.roundLength) {
        pips.replaceChildren(...Array.from({ length: round.roundLength }, () => h('i')));
        pipCount = round.roundLength;
      }
      const filled = round.phase === 'input' ? round.inputIndex : 0;
      Array.from(pips.children).forEach((pip, i) => setClass(pip as El, 'on', i < filled));
    },
    detail() {
      return [`${round.mistakes} wrong ${round.mistakes === 1 ? 'rune' : 'runes'}`];
    },
    destroy() {
      window.removeEventListener('keydown', onKey);
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
    },
  };
}
