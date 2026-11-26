import { PERFECT_STRIKE, PerfectStrike, type StrikeGrade } from '../../arcade/games';
import { h, setClass, setText } from '../dom';
import type { GameView, ViewContext } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';
const GRADE_TEXT: Record<StrikeGrade, string> = { perfect: 'Perfect', good: 'Good', ok: 'Glancing', miss: 'Missed' };

function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

/** Perfect Strike: a needle sweeps a dial. Strike to stop it inside the glowing arc. */
export function buildPerfectStrike(ctx: ViewContext): GameView {
  const round = new PerfectStrike();
  const swingText = h('span', { class: 'gr-clock', 'data-testid': 'strike-swing' });
  const pips = Array.from({ length: PERFECT_STRIKE.attempts }, () => h('i'));
  ctx.hud.append(h('div', { class: 'gr-hud-row' }, [h('div', { class: 'ps-pips' }, pips), swingText]));

  const svg = svgEl('svg', { viewBox: '0 0 100 100', class: 'ps-dial-svg', 'aria-hidden': 'true' });
  svg.append(svgEl('circle', { cx: '50', cy: '50', r: '44', class: 'ps-rim' }), svgEl('circle', { cx: '50', cy: '50', r: '38', class: 'ps-track' }));
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const long = i % 3 === 0;
    const r1 = long ? 40.5 : 41.5;
    svg.append(
      svgEl('line', {
        x1: String(50 + Math.sin(a) * r1),
        y1: String(50 - Math.cos(a) * r1),
        x2: String(50 + Math.sin(a) * 44),
        y2: String(50 - Math.cos(a) * 44),
        class: long ? 'ps-tick ps-tick--long' : 'ps-tick',
      }),
    );
  }
  const arc = svgEl('circle', { cx: '50', cy: '50', r: '38', class: 'ps-arc', pathLength: '100' });
  const core = svgEl('circle', { cx: '50', cy: '50', r: '38', class: 'ps-core', pathLength: '100' });
  const mark = svgEl('circle', { cx: '50', cy: '12', r: '3', class: 'ps-mark' });
  const needle = svgEl('g', { class: 'ps-needle' });
  needle.append(svgEl('line', { x1: '50', y1: '50', x2: '50', y2: '9', class: 'ps-needle-line' }), svgEl('circle', { cx: '50', cy: '9', r: '2.6', class: 'ps-needle-tip' }));
  svg.append(arc, core, mark, needle, svgEl('circle', { cx: '50', cy: '50', r: '5', class: 'ps-hub' }));

  const grade = h('p', { class: 'ps-grade', 'data-testid': 'strike-grade' }, ['Ready']);
  const sub = h('p', { class: 'ps-sub' }, ['Stop the needle in the arc']);
  const readout = h('div', { class: 'ps-readout' }, [grade, sub]);
  const dial = h('div', { class: 'ps-dial', 'data-testid': 'strike-track' }, [h('div', { class: 'ps-svg-wrap' }), readout]);
  dial.firstElementChild!.append(svg);
  const btn = h('button', { class: 'ps-btn', type: 'button', 'data-testid': 'strike-btn' }, ['Strike']) as HTMLButtonElement;
  ctx.stage.append(h('div', { class: 'ps-board' }, [dial, btn]));

  let flashTimer = 0;
  const strike = () => {
    const needleAt = round.position;
    const g = round.strike();
    if (!g) return;
    ctx.audio.play(g === 'miss' ? 'denied' : g === 'perfect' ? 'crit' : 'hit');
    setText(grade, GRADE_TEXT[g]);
    setText(sub, g === 'perfect' ? 'Dead centre' : g === 'good' ? 'Close' : g === 'ok' ? 'Just clipped it' : 'Outside the arc');
    dial.dataset.grade = g;
    grade.dataset.grade = g;
    setClass(dial, 'ps-dial--flash', false);
    void dial.offsetWidth;
    setClass(dial, 'ps-dial--flash', true);
    mark.setAttribute('transform', `rotate(${needleAt * 360} 50 50)`);
    mark.setAttribute('class', `ps-mark ps-mark--${g}`);
    window.clearTimeout(flashTimer);
    flashTimer = window.setTimeout(() => setClass(dial, 'ps-dial--flash', false), 600);
  };
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    strike();
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    if (e.repeat) return;
    e.preventDefault();
    strike();
  };
  window.addEventListener('keydown', onKey);

  return {
    round,
    update() {
      const hw = round.zoneHalfWidth;
      const start = (round.zoneCenter - hw) * 360 - 90;
      arc.setAttribute('stroke-dasharray', `${hw * 200} ${100 - hw * 200}`);
      arc.setAttribute('transform', `rotate(${start} 50 50)`);
      const coreHw = hw * 0.3;
      core.setAttribute('stroke-dasharray', `${coreHw * 200} ${100 - coreHw * 200}`);
      core.setAttribute('transform', `rotate(${(round.zoneCenter - coreHw) * 360 - 90} 50 50)`);
      needle.setAttribute('transform', `rotate(${round.position * 360} 50 50)`);
      setText(swingText, `Swing ${Math.min(round.attempt + 1, PERFECT_STRIKE.attempts)} of ${PERFECT_STRIKE.attempts}`);
      pips.forEach((pip, i) => {
        const g = round.grades[i];
        pip.className = g ? `on ${g}` : i === round.attempt ? 'now' : '';
      });
    },
    detail() {
      const perfect = round.grades.filter((g) => g === 'perfect').length;
      return [`${perfect} perfect ${perfect === 1 ? 'strike' : 'strikes'}`];
    },
    destroy() {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(flashTimer);
    },
  };
}
