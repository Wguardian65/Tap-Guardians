import { BALANCE } from '../../config/balance';
import { getTrialBoon } from '../../content/trialBoons';
import { TRIALS, type TrialKind } from '../../content/trials';
import { formatDuration, formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';

interface TrialRefs {
  root: El;
  status: El;
  record: El;
  pick: El;
  start: HTMLButtonElement;
  leave: HTMLButtonElement;
  resume: HTMLButtonElement;
}

interface Hooks {
  /** Close the Trials screen so Start drops the player on the battlefield. */
  onEnterBattle: () => void;
}

const BLURB: Record<TrialKind, () => string[]> = {
  realm: () => [
    `${formatDuration(BALANCE.trials.realmSeconds)} on the real-world clock.`,
    `Harder monsters (${BALANCE.trials.realmHpMultiplier}x health). Boons every ${BALANCE.trials.boonEveryStages} stages.`,
    `${BALANCE.trials.realmCrystalsPerTenStages} crystal / 10 stages · ${BALANCE.trials.realmSigilsPerChunk} Vault Sigil / ${BALANCE.trials.sigilsEveryStages} stages.`,
  ],
  void: () => [
    `${formatDuration(BALANCE.trials.voidSeconds)} on the real-world clock.`,
    `${BALANCE.trials.voidHpMultiplier}x health · ${BALANCE.trials.voidGoldMultiplier}x gold. Boons every ${BALANCE.trials.boonEveryStages} stages.`,
    `${BALANCE.trials.voidCrystalsPerTenStages} crystals / 10 stages · ${BALANCE.trials.voidSigilsPerChunk} Vault Sigils / ${BALANCE.trials.sigilsEveryStages} stages.`,
  ],
};

const LABEL: Record<TrialKind, string> = { realm: 'Realm Trial', void: 'Void Trial' };

/** Timed park-and-restore climbs with a Guardian pick and Trial Boons. */
export class TrialsPanel {
  readonly el: El;
  private controller: GameController;
  private onEnterBattle: () => void;
  private cards = new Map<TrialKind, TrialRefs>();
  private lastResult: El;
  private boonModal: El;
  private boonChoices: El;
  /** Last painted offer, so we do not rebuild buttons every HUD refresh (that ate taps). */
  private paintedBoons: string | null = null;
  private selected = new Map<TrialKind, string>();

  constructor(controller: GameController, hooks: Hooks) {
    this.controller = controller;
    this.onEnterBattle = hooks.onEnterBattle;
    this.lastResult = h('p', { class: 'trial-last', 'data-testid': 'trial-last' });
    this.boonChoices = h('div', { class: 'trial-boon-choices', 'data-testid': 'trial-boon-choices' });
    this.boonModal = h('div', { class: 'trial-boon-modal hidden', 'data-testid': 'trial-boon-modal' }, [
      h('div', { class: 'trial-boon-card' }, [
        h('h3', {}, ['Choose a Trial Boon']),
        h('p', { class: 'panel-intro' }, ['Combat waits until you pick. The event timer keeps running.']),
        this.boonChoices,
      ]),
    ]);

    const list = h('div', { class: 'trial-list', 'data-testid': 'trial-list' });
    for (const def of TRIALS) {
      const refs = this.makeCard(def.id, def.name, def.summary);
      this.cards.set(def.id, refs);
      list.append(refs.root);
    }

    // Boon modal lives on the game root (see GameUI), not inside the screen — Start closes the
    // Trials page so the pick must still appear over the battlefield.
    this.el = h('div', { class: 'trials-panel', 'data-testid': 'trials-panel' }, [
      h('p', { class: 'panel-intro', 'data-testid': 'trials-summary' }, [
        'Start a Trial to jump into battle with a fresh climb. Your main run is set aside and comes back exactly when the Trial ends. Stages here never raise your Best stage.',
      ]),
      list,
      h('section', { class: 'journal-section' }, [h('h3', {}, ['Last trial']), this.lastResult]),
    ]);
  }

  /** Full-screen boon picker; mount on the game root so it works while the Trials page is closed. */
  get boonLayer(): El {
    return this.boonModal;
  }

  headline(): string {
    const trial = this.controller.sim.state.trial;
    if (!trial) return 'Multi-day climbs';
    return `${LABEL[trial.kind]} · ${formatDuration(trial.timeLeft)} left`;
  }

  private makeCard(kind: TrialKind, name: string, summary: string): TrialRefs {
    const status = h('p', { class: 'trial-status', 'data-testid': `trial-status-${kind}` });
    const record = h('p', { class: 'trial-record', 'data-testid': `trial-record-${kind}` });
    const pick = h('div', { class: 'trial-guardian-pick', 'data-testid': `trial-pick-${kind}` });
    const rules = h(
      'ul',
      { class: 'trial-blurb' },
      BLURB[kind]().map((line) => h('li', {}, [line])),
    );
    const start = h('button', { class: 'companion-action trial-start-btn', type: 'button', 'data-testid': `start-trial-${kind}` }, [
      `Start ${LABEL[kind]}`,
    ]) as HTMLButtonElement;
    const resume = h('button', { class: 'companion-action trial-start-btn', type: 'button', 'data-testid': `resume-trial-${kind}` }, [
      'Back to battle',
    ]) as HTMLButtonElement;
    const leave = h('button', { class: 'companion-action trial-leave-btn', type: 'button', 'data-testid': `leave-trial-${kind}` }, [
      'End trial early',
    ]) as HTMLButtonElement;
    start.addEventListener('click', () => {
      const characterId = this.selected.get(kind) ?? this.controller.sim.ownedGuardians()[0]?.id;
      if (!characterId) return;
      if (!this.controller.startTrial(kind, characterId)) return;
      this.controller.audio.play('realm');
      this.onEnterBattle();
    });
    resume.addEventListener('click', () => {
      this.onEnterBattle();
      this.controller.audio.play('ui');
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
      record,
      h('div', { class: 'trial-actions' }, [start, resume, leave]),
    ]);
    return { root, status, record, pick, start, leave, resume };
  }

  private paintGuardianPick(kind: TrialKind, refs: TrialRefs, locked: boolean): void {
    const owned = this.controller.sim.ownedGuardians();
    if (!this.selected.has(kind) && owned[0]) this.selected.set(kind, owned[0].id);
    const selected = this.selected.get(kind);
    refs.pick.replaceChildren(
      h('p', { class: 'trial-pick-label' }, ['Guardian for this Trial']),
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
    const key = pending?.join('|') ?? null;
    setClass(this.boonModal, 'hidden', !pending);
    if (key === this.paintedBoons) return;
    this.paintedBoons = key;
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
        btn.addEventListener('pointerdown', (e) => e.stopPropagation());
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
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
        const boonNote = active.pendingBoons ? ' Pick a Trial Boon to keep fighting.' : '';
        setText(
          refs.status,
          `Live · stage ${state.stage} · best ${best} · ${formatDuration(active.timeLeft)} left.${boonNote}`,
        );
      } else if (otherActive) {
        setText(refs.status, `${LABEL[active!.kind]} is already running.`);
      } else if (towerBusy) {
        setText(refs.status, 'Leave the Tower first.');
      } else if (!unlocked) {
        setText(refs.status, `Unlocks at Best stage ${unlock} (yours is ${state.highestStage}).`);
      } else {
        setText(refs.status, 'Pick a Guardian, then Start — you jump straight into battle.');
      }
      setText(
        refs.record,
        record.runs > 0
          ? `Personal best: stage ${formatNumber(record.best)} · ${record.runs} run${record.runs === 1 ? '' : 's'}`
          : 'No runs yet.',
      );
      refs.start.hidden = isActive;
      refs.resume.hidden = !isActive;
      refs.start.disabled = !unlocked || active !== null || towerBusy || c.sim.ownedGuardians().length === 0;
      refs.leave.disabled = !isActive;
      refs.resume.disabled = !isActive;
    }

    const last = state.lastTrial;
    if (last) {
      const reason = last.reason === 'timeUp' ? 'Time ran out' : 'Ended early';
      const sigilBit = last.sigils > 0 ? ` · ${last.sigils} Vault Sigils` : '';
      setText(
        this.lastResult,
        `${reason}: ${LABEL[last.kind]} reached stage ${last.stage} · ${last.crystals} crystals${sigilBit}.`,
      );
    } else {
      setText(this.lastResult, 'No trial finished yet.');
    }
  }
}
