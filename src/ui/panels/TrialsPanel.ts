import { BALANCE } from '../../config/balance';
import { getTrialBoon } from '../../content/trialBoons';
import { TRIALS, type TrialKind } from '../../content/trials';
import { formatDuration, formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';

interface TrialRefs {
  root: El;
  status: El;
  reward: El;
  record: El;
  pick: El;
  start: HTMLButtonElement;
  leave: HTMLButtonElement;
}

const RULES: Record<TrialKind, () => string[]> = {
  realm: () => [
    `${formatDuration(BALANCE.trials.realmSeconds)} on the clock.`,
    `Unlocks at stage ${BALANCE.trials.realmUnlockStage}.`,
    `Pick an owned Guardian. Your main run is set aside and restored when the trial ends.`,
    `Monsters have ${BALANCE.trials.realmHpMultiplier}x health versus your main run.`,
    `Every ${BALANCE.trials.boonEveryStages} stages, choose one of ${BALANCE.trials.boonChoices} Trial Boons.`,
    `Pays ${BALANCE.trials.realmCrystalsPerTenStages} Realm Crystal per 10 stages, and ${BALANCE.trials.realmSigilsPerChunk} Vault Sigil every ${BALANCE.trials.sigilsEveryStages} stages.`,
  ],
  void: () => [
    `${formatDuration(BALANCE.trials.voidSeconds)} on the clock.`,
    `Unlocks at stage ${BALANCE.trials.voidUnlockStage}.`,
    `Monsters have ${BALANCE.trials.voidHpMultiplier}x health and drop ${BALANCE.trials.voidGoldMultiplier}x gold.`,
    `Every ${BALANCE.trials.boonEveryStages} stages, choose one of ${BALANCE.trials.boonChoices} Trial Boons.`,
    `Pays ${BALANCE.trials.voidCrystalsPerTenStages} Realm Crystals per 10 stages, and ${BALANCE.trials.voidSigilsPerChunk} Vault Sigils every ${BALANCE.trials.sigilsEveryStages} stages.`,
  ],
};

const LABEL: Record<TrialKind, string> = { realm: 'Realm Trial', void: 'Void Trial' };

/** Timed park-and-restore climbs with a Guardian pick and Trial Boons. */
export class TrialsPanel {
  readonly el: El;
  private controller: GameController;
  private cards = new Map<TrialKind, TrialRefs>();
  private lastResult: El;
  private boonModal: El;
  private boonChoices: El;
  private selected = new Map<TrialKind, string>();

  constructor(controller: GameController) {
    this.controller = controller;
    this.lastResult = h('p', { class: 'trial-last', 'data-testid': 'trial-last' });
    this.boonChoices = h('div', { class: 'trial-boon-choices', 'data-testid': 'trial-boon-choices' });
    this.boonModal = h('div', { class: 'trial-boon-modal hidden', 'data-testid': 'trial-boon-modal' }, [
      h('div', { class: 'trial-boon-card' }, [
        h('h3', {}, ['Trial Boon']),
        h('p', { class: 'panel-intro' }, ['Pick one. The clock pauses until you choose.']),
        this.boonChoices,
      ]),
    ]);

    const list = h('div', { class: 'trial-list', 'data-testid': 'trial-list' });
    for (const def of TRIALS) {
      const refs = this.makeCard(def.id, def.name, def.summary);
      this.cards.set(def.id, refs);
      list.append(refs.root);
    }

    this.el = h('div', { class: 'trials-panel', 'data-testid': 'trials-panel' }, [
      h('p', { class: 'panel-intro', 'data-testid': 'trials-summary' }, [
        'Trials are timed climbs for crystals and Vault Sigils. Your main run is set aside while one is active, then restored exactly when it ends. Trial stages never raise your Best stage.',
      ]),
      list,
      h('section', { class: 'journal-section' }, [h('h3', {}, ['Last trial']), this.lastResult]),
      this.boonModal,
    ]);
  }

  headline(): string {
    const trial = this.controller.sim.state.trial;
    if (!trial) return 'Timed climbs';
    return `${LABEL[trial.kind]} · ${formatDuration(trial.timeLeft)}`;
  }

  private makeCard(kind: TrialKind, name: string, summary: string): TrialRefs {
    const status = h('p', { class: 'trial-status', 'data-testid': `trial-status-${kind}` });
    const reward = h('p', { class: 'trial-reward', 'data-testid': `trial-reward-${kind}` });
    const record = h('p', { class: 'trial-record', 'data-testid': `trial-record-${kind}` });
    const pick = h('div', { class: 'trial-guardian-pick', 'data-testid': `trial-pick-${kind}` });
    const rules = h('ul', { class: 'rebirth-list' }, RULES[kind]().map((line) => h('li', {}, [line])));
    const start = h('button', { class: 'companion-action', type: 'button', 'data-testid': `start-trial-${kind}` }, [
      `Start ${LABEL[kind]}`,
    ]) as HTMLButtonElement;
    const leave = h('button', { class: 'companion-action', type: 'button', 'data-testid': `leave-trial-${kind}` }, [
      'Leave trial',
    ]) as HTMLButtonElement;
    start.addEventListener('click', () => {
      const characterId = this.selected.get(kind) ?? this.controller.sim.ownedGuardians()[0]?.id;
      if (!characterId) return;
      if (this.controller.startTrial(kind, characterId)) this.controller.audio.play('realm');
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
      pick,
      status,
      reward,
      record,
      h('div', { class: 'trial-actions' }, [start, leave]),
    ]);
    return { root, status, reward, record, pick, start, leave };
  }

  private paintGuardianPick(kind: TrialKind, refs: TrialRefs, locked: boolean): void {
    const owned = this.controller.sim.ownedGuardians();
    if (!this.selected.has(kind) && owned[0]) this.selected.set(kind, owned[0].id);
    const selected = this.selected.get(kind);
    refs.pick.replaceChildren(
      h('p', { class: 'trial-pick-label' }, ['Guardian for this run']),
      h(
        'div',
        { class: 'trial-pick-row' },
        owned.length === 0
          ? [h('p', { class: 'panel-intro' }, ['Own a Guardian first.'])]
          : owned.map((g) => {
              const btn = h(
                'button',
                {
                  class: `trial-pick-btn${selected === g.id ? ' trial-pick-btn--on' : ''}`,
                  type: 'button',
                  'data-testid': `trial-guardian-${kind}-${g.id}`,
                  ...(locked ? { disabled: '' } : {}),
                },
                [g.name],
              ) as HTMLButtonElement;
              btn.addEventListener('click', () => {
                this.selected.set(kind, g.id);
                this.update();
              });
              return btn;
            }),
      ),
    );
  }

  private paintBoonModal(): void {
    const trial = this.controller.sim.state.trial;
    const pending = trial?.pendingBoons ?? null;
    setClass(this.boonModal, 'hidden', !pending);
    if (!pending) {
      this.boonChoices.replaceChildren();
      return;
    }
    this.boonChoices.replaceChildren(
      ...pending.map((id) => {
        const def = getTrialBoon(id)!;
        const btn = h('button', { class: 'trial-boon-btn', type: 'button', 'data-testid': `trial-boon-${id}` }, [
          h('strong', {}, [def.name]),
          h('span', {}, [def.summary]),
        ]) as HTMLButtonElement;
        btn.addEventListener('click', () => {
          if (this.controller.pickTrialBoon(id)) this.controller.audio.play('discovery');
          this.update();
        });
        return btn;
      }),
    );
  }

  update(): void {
    const c = this.controller;
    const state = c.sim.state;
    const active = state.trial;
    this.paintBoonModal();

    for (const def of TRIALS) {
      const refs = this.cards.get(def.id);
      if (!refs) continue;
      const kind = def.id;
      const unlock = c.sim.trialUnlockStage(kind);
      const record = state.trials[kind];
      const isActive = active?.kind === kind;
      const otherActive = active !== null && !isActive;
      const unlocked = state.highestStage >= unlock;
      const towerBusy = state.tower !== null;

      this.paintGuardianPick(kind, refs, isActive || otherActive || towerBusy || !unlocked);
      setClass(refs.root, 'trial-card--active', isActive);
      if (isActive && active) {
        const best = Math.max(active.bestStage, state.stage);
        const boonNote = active.pendingBoons ? ' Pick a Trial Boon to continue.' : '';
        setText(
          refs.status,
          `Running as ${active.characterId}: stage ${state.stage} with ${formatDuration(active.timeLeft)} left. Best this trial: stage ${best}.${boonNote}`,
        );
        setText(
          refs.reward,
          `Leaving now pays ${c.sim.trialCrystals(kind, best)} Realm Crystals and ${c.sim.trialSigils(kind, best)} Vault Sigils.`,
        );
      } else if (otherActive) {
        setText(refs.status, `${LABEL[active!.kind]} is running. Finish or leave it first.`);
        setText(refs.reward, '');
      } else if (towerBusy) {
        setText(refs.status, 'Leave the Tower first.');
        setText(refs.reward, '');
      } else if (!unlocked) {
        setText(
          refs.status,
          `Locked. Reach stage ${unlock} in your main run to unlock. Your best is stage ${state.highestStage}.`,
        );
        setText(refs.reward, '');
      } else {
        setText(refs.status, 'Ready to start. Pick a Guardian, then begin.');
        setText(refs.reward, '');
      }
      setText(
        refs.record,
        record.runs > 0
          ? `Best stage ${formatNumber(record.best)} over ${record.runs} run${record.runs === 1 ? '' : 's'}.`
          : 'No runs yet.',
      );
      refs.start.disabled = !unlocked || active !== null || towerBusy || c.sim.ownedGuardians().length === 0;
      refs.leave.disabled = !isActive;
    }

    const last = state.lastTrial;
    if (last) {
      const reason = last.reason === 'timeUp' ? 'The timer ran out' : 'You left early';
      const sigilBit = last.sigils > 0 ? ` and ${last.sigils} Vault Sigils` : '';
      setText(
        this.lastResult,
        `${reason}. ${LABEL[last.kind]} as ${last.characterId} reached stage ${last.stage} and paid ${last.crystals} Realm Crystals${sigilBit}.`,
      );
    } else {
      setText(this.lastResult, 'No trial finished yet.');
    }
  }
}
