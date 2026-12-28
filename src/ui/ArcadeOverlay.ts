import { getArcadeDef, type ArcadeDef, type ArcadeKind } from '../content/arcade';
import { formatNumber } from '../core/format';
import type { GameController } from '../game/GameController';
import { buildGemRush } from './arcade/gemRushView';
import { buildMeteorDash } from './arcade/meteorDashView';
import { buildPerfectStrike } from './arcade/perfectStrikeView';
import { buildRuneEcho } from './arcade/runeEchoView';
import type { GameView, ViewContext } from './arcade/types';
import { h, icon, setText, type El } from './dom';

type Phase = 'idle' | 'countdown' | 'playing' | 'paused' | 'done';

const COUNTDOWN_STEPS = ['3', '2', '1', 'Go'];
const STEP_SECONDS = 0.75;

const BUILDERS: Record<ArcadeKind, (ctx: ViewContext) => GameView> = {
  orbs: buildGemRush,
  dash: buildMeteorDash,
  runes: buildRuneEcho,
  strike: buildPerfectStrike,
};

const RANKS: { min: number; label: string }[] = [
  { min: 0.95, label: 'S' },
  { min: 0.7, label: 'A' },
  { min: 0.4, label: 'B' },
  { min: 0, label: 'C' },
];

/**
 * The mini-game screen. It covers the whole battlefield so nothing behind it distracts, counts the player in, lets them
 * pause or leave without losing what they earned, and shows a result card. The games themselves live in `./arcade`.
 */
export class ArcadeOverlay {
  readonly el: El;
  private controller: GameController;
  private title: El;
  private score: El;
  private hud: El;
  private stage: El;
  private hint: El;
  private countdown: El;
  private pauseCard: El;
  private footer: El;
  private backBtn: HTMLButtonElement;
  private finishBtn: HTMLButtonElement;
  private kind: ArcadeKind | null = null;
  private def: ArcadeDef | null = null;
  private view: GameView | null = null;
  private phase: Phase = 'idle';
  private raf = 0;
  private last = 0;
  private countdownLeft = 0;
  private shownStep = '';

  constructor(controller: GameController) {
    this.controller = controller;
    this.title = h('h2', { class: 'screen-title', 'data-testid': 'arcade-title' });
    this.score = h('span', { class: 'screen-meta arcade-score', 'data-testid': 'arcade-score' });
    this.hud = h('div', { class: 'arcade-hud' });
    this.stage = h('div', { class: 'arcade-stage', 'data-testid': 'arcade-stage' });
    this.hint = h('p', { class: 'arcade-hint', 'data-testid': 'arcade-hint' });
    this.countdown = h('div', { class: 'arcade-countdown', hidden: '', 'data-testid': 'arcade-countdown' });
    this.pauseCard = h('div', { class: 'arcade-pause', hidden: '', 'data-testid': 'arcade-pause' });
    this.backBtn = h('button', { class: 'screen-back', type: 'button', 'aria-label': 'Leave the game', 'data-testid': 'arcade-back' }, [icon('close', 'icon icon--sm'), h('span', {}, ['Back'])]) as HTMLButtonElement;
    this.finishBtn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'arcade-finish' }, ['Finish and collect']) as HTMLButtonElement;
    this.footer = h('div', { class: 'arcade-footer' }, [this.finishBtn]);

    const play = h('div', { class: 'arcade-play' }, [this.hud, this.stage, this.countdown, this.pauseCard]);
    this.el = h(
      'section',
      { class: 'screen arcade-screen', hidden: '', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'arcade-screen-title', 'data-testid': 'arcade-modal' },
      [
        h('header', { class: 'screen-head' }, [this.backBtn, this.title, this.score]),
        h('div', { class: 'arcade-body' }, [this.hint, play, this.footer]),
      ],
    );
    this.title.id = 'arcade-screen-title';

    this.el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      controller.audio.unlock();
    });
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.backBtn.addEventListener('click', () => this.requestLeave());
    this.finishBtn.addEventListener('click', () => this.finishNow());
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.el.hidden) {
        e.preventDefault();
        this.requestLeave();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && (this.phase === 'playing' || this.phase === 'countdown')) this.pause();
    });
  }

  get isOpen(): boolean {
    return !this.el.hidden;
  }

  /** The energy must already be spent via controller.startArcade. */
  open(kind: ArcadeKind): void {
    const def = getArcadeDef(kind);
    if (!def) return;
    this.teardownView();
    this.kind = kind;
    this.def = def;
    this.el.style.setProperty('--arcade', def.color);
    this.el.dataset.game = kind;
    setText(this.title, def.name);
    setText(this.hint, def.howTo);
    setText(this.score, '0 pts');
    this.hud.replaceChildren();
    this.stage.replaceChildren();
    this.stage.className = `arcade-stage arcade-stage--${kind}`;
    this.pauseCard.hidden = true;
    this.footer.hidden = false;
    this.view = BUILDERS[kind]({ hud: this.hud, stage: this.stage, audio: this.controller.audio });
    this.el.hidden = false;
    this.view.update();
    this.phase = 'countdown';
    this.countdownLeft = STEP_SECONDS * COUNTDOWN_STEPS.length;
    this.shownStep = '';
    this.countdown.hidden = false;
    this.renderCountdown();
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  /** Closes the screen. A round still in progress is paid out with what has been earned so far. */
  close(): void {
    if (this.phase === 'playing' || this.phase === 'countdown' || this.phase === 'paused') this.finishRound();
    cancelAnimationFrame(this.raf);
    this.teardownView();
    this.phase = 'idle';
    this.el.hidden = true;
  }

  private requestLeave(): void {
    if (this.phase === 'done' || this.phase === 'idle') {
      this.close();
      return;
    }
    if (this.phase === 'paused') {
      this.resume();
      return;
    }
    this.pause();
  }

  private pause(): void {
    if (this.phase !== 'playing' && this.phase !== 'countdown') return;
    this.phase = 'paused';
    this.countdown.hidden = true;
    const resume = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'arcade-resume' }, ['Resume']);
    const leave = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'arcade-leave' }, ['Leave and collect']);
    resume.addEventListener('click', () => this.resume());
    leave.addEventListener('click', () => this.finishRound());
    this.pauseCard.replaceChildren(
      h('h3', {}, ['Paused']),
      h('p', {}, [`You keep what you have earned so far: ${this.view?.round.scoreLabel() ?? ''}.`]),
      resume,
      leave,
    );
    this.pauseCard.hidden = false;
    resume.focus({ preventScroll: true });
  }

  private resume(): void {
    if (this.phase !== 'paused') return;
    this.pauseCard.hidden = true;
    this.phase = 'countdown';
    this.countdownLeft = STEP_SECONDS * 2;
    this.countdown.hidden = false;
    this.shownStep = '';
    this.last = performance.now();
    this.renderCountdown();
  }

  private finishNow(): void {
    if (this.phase === 'playing' || this.phase === 'countdown') this.finishRound();
  }

  private teardownView(): void {
    this.view?.destroy();
    this.view = null;
  }

  private renderCountdown(): void {
    const total = STEP_SECONDS * COUNTDOWN_STEPS.length;
    const elapsed = total - this.countdownLeft;
    const step = COUNTDOWN_STEPS[Math.min(COUNTDOWN_STEPS.length - 1, Math.max(0, Math.floor(elapsed / STEP_SECONDS)))];
    if (step === this.shownStep) return;
    this.shownStep = step;
    const num = h('span', { class: 'arcade-count-num' }, [step]);
    this.countdown.replaceChildren(num);
    if (step !== 'Go') this.controller.audio.play('ui');
  }

  private frame(now: number): void {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    const view = this.view;
    if (!view) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (this.phase === 'countdown') {
      this.countdownLeft -= dt;
      view.update();
      if (this.countdownLeft <= 0) {
        this.phase = 'playing';
        this.countdown.hidden = true;
      } else {
        this.renderCountdown();
      }
      return;
    }
    if (this.phase !== 'playing') return;
    view.round.update(dt);
    view.update();
    setText(this.score, view.round.scoreLabel());
    if (view.round.done) this.finishRound();
  }

  /** Pays the round out through the controller and swaps the game for the result card. */
  private finishRound(): void {
    const view = this.view;
    const kind = this.kind;
    if (!view || !kind || this.phase === 'done') return;
    this.phase = 'done';
    this.pauseCard.hidden = true;
    this.countdown.hidden = true;
    view.round.finish();
    view.update();
    const c = this.controller;
    const reward = c.finishArcade(kind, view.round.perf());
    const notation = c.sim.state.settings.notation;
    const again = c.sim.canStartArcade();
    const energy = Math.floor(c.sim.arcadeEnergy);
    const detail = view.detail();
    const scoreLabel = view.round.scoreLabel();
    this.teardownView();

    const rank = RANKS.find((r) => reward.perf >= r.min)!.label;
    const playAgain = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'arcade-again' }, [again ? `Play again (${energy} left)` : 'Out of energy']) as HTMLButtonElement;
    playAgain.disabled = !again;
    playAgain.addEventListener('click', () => {
      if (kind && c.startArcade(kind)) this.open(kind);
    });
    const done = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'arcade-close' }, ['Back to the arcade']);
    done.addEventListener('click', () => this.close());

    const rewards = h('div', { class: 'arcade-rewards' }, [
      h('span', { class: 'reward reward--gold', 'data-testid': 'arcade-gold' }, [`+${formatNumber(reward.gold, { notation })} gold`]),
    ]);
    if (reward.crystals > 0) rewards.append(h('span', { class: 'reward reward--crystal' }, [`+${reward.crystals} Realm Crystal${reward.crystals > 1 ? 's' : ''}`]));

    const result = h('div', { class: 'arcade-result', 'data-testid': 'arcade-result' }, [
      h('div', { class: `arcade-rank arcade-rank--${rank.toLowerCase()}`, style: `--pct:${Math.round(reward.perf * 100)}%` }, [
        h('span', { class: 'arcade-rank-letter' }, [rank]),
        h('span', { class: 'arcade-rank-pct' }, [`${Math.round(reward.perf * 100)}%`]),
      ]),
      h('p', { class: 'arcade-score-line' }, [scoreLabel]),
      ...detail.map((line) => h('p', { class: 'arcade-detail' }, [line])),
      reward.newBest ? h('p', { class: 'arcade-newbest' }, ['New personal best']) : h('span'),
      rewards,
      h('div', { class: 'arcade-result-actions' }, [playAgain, done]),
    ]);
    this.hud.replaceChildren();
    this.stage.replaceChildren(result);
    this.stage.className = 'arcade-stage arcade-stage--done';
    this.countdown.hidden = true;
    this.pauseCard.hidden = true;
    this.footer.hidden = true;
    setText(this.hint, `${this.def?.name ?? 'Round'} complete.`);
    setText(this.score, scoreLabel);
    playAgain.focus({ preventScroll: true });
  }
}
