import { ARCADE_GAMES, type ArcadeKind } from '../../content/arcade';
import { formatDuration, formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';
import { fillArtSlot, loadPaintedArt, onPaintedArtReady } from '../paintedArt';

interface CardRefs {
  best: El;
  fill: El;
  play: HTMLButtonElement;
}

const EMBLEMS: Record<ArcadeKind, string> = {
  orbs: '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,4 27,13 16,28 5,13" fill="currentColor" opacity=".9"/><path d="M5 13H27M11 13L16 4L21 13L16 28Z" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.3"/></svg>',
  dash: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 20Q6 28 16 28Q26 28 27 20Z" fill="currentColor"/><polygon points="16,3 20,9 16,15 12,9" fill="#fff" opacity=".85"/><circle cx="25" cy="8" r="3.2" fill="currentColor" opacity=".55"/></svg>',
  runes: '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,3 22,10 16,13 10,10" fill="currentColor"/><circle cx="25" cy="16" r="4" fill="currentColor" opacity=".7"/><rect x="12" y="19" width="8" height="8" rx="1" fill="currentColor" opacity=".85"/><circle cx="7" cy="16" r="4" fill="currentColor" opacity=".55"/></svg>',
  strike: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="3" opacity=".5"/><path d="M16 16L22 7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M8 11A11 11 0 0 1 16 5" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>',
};

/** Mini-games to play between taps. Each play costs one energy, which comes back over time. */
export class ArcadePanel {
  readonly el: El;
  private controller: GameController;
  private pips: El[] = [];
  private status: El;
  private reward: El;
  private cards = new Map<ArcadeKind, CardRefs>();

  constructor(controller: GameController, onPlay: (kind: ArcadeKind) => void) {
    this.controller = controller;
    const max = controller.sim.cfg.arcade.maxEnergy;
    for (let i = 0; i < max; i++) this.pips.push(h('span', { class: 'energy-pip' }));
    this.status = h('p', { class: 'energy-status', 'data-testid': 'arcade-status' });
    this.reward = h('p', { class: 'panel-intro', 'data-testid': 'arcade-reward' });

    const list = h('div', { class: 'arcade-list' });
    for (const def of ARCADE_GAMES) {
      const best = h('span', { class: 'arcade-best', 'data-testid': `arcade-best-${def.id}` });
      const fill = h('span', { class: 'arcade-best-fill' });
      const play = h('button', { class: 'arcade-play-btn', type: 'button', 'data-testid': `play-${def.id}` }, ['Play']) as HTMLButtonElement;
      play.addEventListener('click', () => {
        if (this.controller.startArcade(def.id)) onPlay(def.id);
        this.update();
      });
      this.cards.set(def.id, { best, fill, play });
      // The painted game icon (public/assets/ui/arcade/game-<id>.webp) when listed, else the drawn emblem.
      const emblem = h('div', { class: 'arcade-emblem', 'data-testid': `arcade-emblem-${def.id}` });
      const paint = (): void => fillArtSlot(emblem, 'arcade', `game-${def.id}`, EMBLEMS[def.id]);
      paint();
      onPaintedArtReady(paint);
      void loadPaintedArt();
      list.append(
        h('article', { class: 'arcade-card', 'data-arcade': def.id, style: `--arcade: ${def.color}` }, [
          emblem,
          h('div', { class: 'arcade-info' }, [
            h('h3', {}, [def.name]),
            h('p', { class: 'arcade-blurb' }, [def.blurb]),
            h('div', { class: 'arcade-best-row' }, [h('span', { class: 'arcade-best-bar' }, [fill]), best, h('span', { class: 'arcade-time' }, [`${def.seconds}s`])]),
          ]),
          play,
        ]),
      );
    }

    this.el = h('div', { class: 'arcade-panel', 'data-testid': 'arcade-panel' }, [
      h('section', { class: 'energy-card' }, [
        h('div', { class: 'energy-row' }, [h('span', { class: 'energy-label' }, ['Energy']), h('div', { class: 'energy-pips', 'data-testid': 'arcade-energy' }, this.pips)]),
        this.status,
      ]),
      this.reward,
      list,
    ]);
  }

  /** A short line for the screen header: how many plays are ready. */
  headline(): string {
    return `Energy ${Math.floor(this.controller.sim.state.arcade.energy)}/${this.pips.length}`;
  }

  update(): void {
    const c = this.controller;
    const sim = c.sim;
    const a = sim.state.arcade;
    const whole = Math.floor(a.energy);
    this.pips.forEach((pip, i) => {
      setClass(pip, 'energy-pip--full', i < whole);
      setClass(pip, 'energy-pip--filling', i === whole && whole < this.pips.length);
      if (i === whole && whole < this.pips.length) pip.style.setProperty('--fill', `${Math.round((a.energy - whole) * 100)}%`);
    });
    const trial = sim.state.tower !== null;
    setText(
      this.status,
      trial
        ? 'Leave the Tower first.'
        : whole >= this.pips.length
          ? 'Energy is full. Play to put it to use.'
          : `${whole} of ${this.pips.length} plays ready. Next one in ${formatDuration(Math.ceil(sim.arcadeSecondsToNext))}.`,
    );
    const notation = sim.state.settings.notation;
    setText(this.reward, `Rewards scale with your stage. A flawless run pays ${formatNumber(sim.arcadeGold(1), { notation })} gold, and strong runs also pay Realm Crystals.`);
    for (const [kind, refs] of this.cards) {
      const best = a.best[kind];
      setText(refs.best, best > 0 ? `Best ${best}%` : 'New');
      refs.fill.style.width = `${best}%`;
      refs.play.disabled = !sim.canStartArcade();
    }
  }
}
