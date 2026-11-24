import { BALANCE } from '../../config/balance';
import { TRIALS, type TrialKind } from '../../content/trials';
import { formatDuration, formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';

interface TrialRefs {
  root: El;
  status: El;
  reward: El;
  record: El;
  start: HTMLButtonElement;
  leave: HTMLButtonElement;
}

const RULES: Record<TrialKind, () => string[]> = {
  realm: () => [
    `${formatDuration(BALANCE.trials.realmSeconds)} on the clock.`,
    `Unlocks at stage ${BALANCE.trials.realmUnlockStage}.`,
    `Pays ${BALANCE.trials.realmCrystalsPerTenStages} Realm Crystals for every 10 stages reached.`,
  ],
  void: () => [
    `${formatDuration(BALANCE.trials.voidSeconds)} on the clock.`,
    `Unlocks at stage ${BALANCE.trials.voidUnlockStage}.`,
    `Monsters have ${BALANCE.trials.voidHpMultiplier}x health and drop ${BALANCE.trials.voidGoldMultiplier}x gold.`,
    `Pays ${BALANCE.trials.voidCrystalsPerTenStages} Realm Crystals for every 10 stages reached.`,
  ],
};

const LABEL: Record<TrialKind, string> = { realm: 'Realm Trial', void: 'Void Trial' };

/** Timed challenge runs. Starting one pauses the main run, which is restored exactly when the trial ends. */
export class TrialsPanel {
  readonly el: El;
  private controller: GameController;
  private summary: El;
  private cards = new Map<TrialKind, TrialRefs>();
  private lastResult: El;

  constructor(controller: GameController) {
    this.controller = controller;
    this.summary = h('p', { class: 'panel-intro', 'data-testid': 'trials-summary' }, [
      'Trials are timed runs for crystals. Your main run is set aside while one is active, then restored exactly as it was when the trial ends.',
    ]);
    this.lastResult = h('p', { class: 'trial-last', 'data-testid': 'trial-last' });

    const list = h('div', { class: 'trial-list', 'data-testid': 'trial-list' });
    for (const def of TRIALS) {
      const refs = this.makeCard(def.id, def.name, def.summary);
      this.cards.set(def.id, refs);
      list.append(refs.root);
    }

    this.el = h('div', { class: 'trials-panel', 'data-testid': 'trials-panel' }, [
      this.summary,
      list,
      h('section', { class: 'journal-section' }, [h('h3', {}, ['Last trial']), this.lastResult]),
      h('p', { class: 'panel-intro' }, [
        'Kept through a trial: shards, relics, paths, familiars, crystals, quests, achievements and stats. Set aside and restored: stage, gold, Guardian level, companions, equipment, inventory and abilities.',
      ]),
    ]);
  }

  private makeCard(kind: TrialKind, name: string, summary: string): TrialRefs {
    const status = h('p', { class: 'trial-status', 'data-testid': `trial-status-${kind}` });
    const reward = h('p', { class: 'trial-reward', 'data-testid': `trial-reward-${kind}` });
    const record = h('p', { class: 'trial-record', 'data-testid': `trial-record-${kind}` });
    const rules = h('ul', { class: 'rebirth-list' }, RULES[kind]().map((line) => h('li', {}, [line])));
    const start = h('button', { class: 'companion-action', type: 'button', 'data-testid': `start-trial-${kind}` }, [`Start ${LABEL[kind]}`]) as HTMLButtonElement;
    const leave = h('button', { class: 'companion-action', type: 'button', 'data-testid': `leave-trial-${kind}` }, ['Leave trial']) as HTMLButtonElement;
    start.addEventListener('click', () => {
      if (this.controller.startTrial(kind)) this.controller.audio.play('realm');
      this.update();
    });
    leave.addEventListener('click', () => {
      this.controller.leaveTrial();
      this.update();
    });
    const root = h('article', { class: 'trial-card', 'data-trial': kind }, [
      h('div', { class: 'companion-head' }, [h('h3', {}, [name])]),
      h('p', { class: 'companion-lore' }, [summary]),
      rules,
      status,
      reward,
      record,
      h('div', { class: 'trial-actions' }, [start, leave]),
    ]);
    return { root, status, reward, record, start, leave };
  }

  update(): void {
    const c = this.controller;
    const state = c.sim.state;
    const active = state.trial;

    for (const def of TRIALS) {
      const refs = this.cards.get(def.id);
      if (!refs) continue;
      const kind = def.id;
      const unlock = c.sim.trialUnlockStage(kind);
      const record = state.trials[kind];
      const isActive = active?.kind === kind;
      const otherActive = active !== null && !isActive;
      const unlocked = state.highestStage >= unlock;

      setClass(refs.root, 'trial-card--active', isActive);
      if (isActive && active) {
        const best = Math.max(active.bestStage, state.stage);
        setText(refs.status, `Running: stage ${state.stage} with ${formatDuration(active.timeLeft)} left. Best this trial: stage ${best}.`);
        setText(refs.reward, `Leaving now pays ${c.sim.trialCrystals(kind, best)} Realm Crystals.`);
      } else if (otherActive) {
        setText(refs.status, `${LABEL[active!.kind]} is running. Finish or leave it first.`);
        setText(refs.reward, '');
      } else if (!unlocked) {
        setText(refs.status, `Locked. Reach stage ${unlock} in your main run to unlock. Your best is stage ${state.highestStage}.`);
        setText(refs.reward, '');
      } else {
        setText(refs.status, 'Ready to start.');
        setText(refs.reward, '');
      }
      setText(refs.record, record.runs > 0 ? `Best stage ${formatNumber(record.best)} over ${record.runs} run${record.runs === 1 ? '' : 's'}.` : 'No runs yet.');
      refs.start.disabled = !unlocked || active !== null;
      refs.leave.disabled = !isActive;
    }

    const last = state.lastTrial;
    if (last) {
      const reason = last.reason === 'timeUp' ? 'The timer ran out' : 'You left early';
      setText(
        this.lastResult,
        `${reason}. ${LABEL[last.kind]} reached stage ${last.stage} and paid ${last.crystals} Realm Crystals.`,
      );
    } else {
      setText(this.lastResult, 'No trial finished yet.');
    }
  }
}
