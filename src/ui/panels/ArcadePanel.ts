import { ARCADE_GAMES, type ArcadeKind } from '../../content/arcade';
import { formatDuration, formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';

interface CardRefs {
  best: El;
  play: HTMLButtonElement;
}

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
      const play = h('button', { class: 'companion-action', type: 'button', 'data-testid': `play-${def.id}` }, ['Play']) as HTMLButtonElement;
      play.addEventListener('click', () => {
        if (this.controller.startArcade(def.id)) onPlay(def.id);
        this.update();
      });
      this.cards.set(def.id, { best, play });
      list.append(
        h('article', { class: 'arcade-card', 'data-arcade': def.id }, [
          h('div', { class: 'companion-head' }, [h('h3', {}, [def.name]), best]),
          h('p', { class: 'companion-lore' }, [def.blurb]),
          h('p', { class: 'arcade-how' }, [`${def.howTo} About ${def.seconds} seconds.`]),
          h('div', { class: 'trial-actions' }, [play]),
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
    const trial = sim.state.trial !== null;
    setText(
      this.status,
      trial
        ? 'Finish your trial first.'
        : whole >= this.pips.length
          ? 'Energy is full. Play to put it to use.'
          : `${whole} of ${this.pips.length} plays ready. Next one in ${formatDuration(Math.ceil(sim.arcadeSecondsToNext))}.`,
    );
    const notation = sim.state.settings.notation;
    setText(this.reward, `Rewards scale with your stage. A flawless run pays ${formatNumber(sim.arcadeGold(1), { notation })} gold, and strong runs also pay Realm Crystals.`);
    for (const [kind, refs] of this.cards) {
      const best = a.best[kind];
      setText(refs.best, best > 0 ? `Best ${best}%` : 'Not played');
      refs.play.disabled = !sim.canStartArcade();
    }
  }
}
