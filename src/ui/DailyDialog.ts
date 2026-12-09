import { BALANCE } from '../config/balance';
import { CHEST_TIERS } from '../content/chests';
import { secondsUntilReset } from '../content/quests';
import { formatDuration, formatNumber } from '../core/format';
import type { GameController } from '../game/GameController';
import type { DailyReward } from '../simulation/GameSimulation';
import { h, icon, setText, type El } from './dom';
import type { IconName } from './icons';

type Toast = (message: string, tone?: 'info' | 'warn' | 'good') => void;

/** The daily login reward: seven days in a row, today's claim, and how long until the next. */
export class DailyDialog {
  readonly modal: El;
  private readonly controller: GameController;
  private readonly toast: Toast;
  private readonly days: El;
  private readonly streakLine: El;
  private readonly claimBtn: HTMLButtonElement;
  private readonly closeBtn: HTMLButtonElement;
  private timer = 0;

  constructor(controller: GameController, toast: Toast) {
    this.controller = controller;
    this.toast = toast;
    this.days = h('ol', { class: 'daily-days', 'data-testid': 'daily-days' });
    this.streakLine = h('p', { class: 'daily-streak', 'aria-live': 'polite', 'data-testid': 'daily-streak' });
    this.claimBtn = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'daily-claim' }, ['Claim']);
    this.closeBtn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'daily-close' }, ['Close']);
    const dialog = h('div', { class: 'dialog dialog--daily', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'daily-title' }, [
      h('div', { class: 'dialog-head' }, [h('h2', { id: 'daily-title' }, ['Daily reward']), h('span')]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [
        h('p', { class: 'setting-hint' }, ['Come back every day for a bigger reward. Missing a day starts the week again.']),
        this.days,
        this.streakLine,
      ]),
      h('div', { class: 'dialog-actions' }, [this.closeBtn, this.claimBtn]),
    ]);
    this.modal = h('div', { class: 'modal', hidden: '', 'data-testid': 'daily-modal' }, [dialog]);
    this.modal.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) this.close();
    });
    this.closeBtn.addEventListener('click', () => this.close());
    this.claimBtn.addEventListener('click', () => this.claim());
  }

  get isOpen(): boolean {
    return !this.modal.hidden;
  }

  /** Short text for the menu tile. */
  headline(): string {
    const st = this.controller.sim.dailyStatus();
    if (st.available) return `Day ${st.day} ready!`;
    return st.streak > 1 ? `${st.streak}-day streak` : 'Claimed today';
  }

  get available(): boolean {
    return this.controller.sim.dailyStatus().available;
  }

  private rewardParts(r: DailyReward): { icon: IconName; text: string }[] {
    const parts: { icon: IconName; text: string }[] = [];
    if (r.gold.gt(0)) parts.push({ icon: 'gold', text: formatNumber(r.gold, { notation: this.controller.settings.notation }) });
    if (r.crystals > 0) parts.push({ icon: 'crystal', text: `${r.crystals} crystal${r.crystals === 1 ? '' : 's'}` });
    if (r.keys > 0) {
      const tier = CHEST_TIERS[r.keyMinTier];
      const kind = r.keyMinTier > 0 && tier ? `${tier.keyName}+` : 'key';
      parts.push({ icon: 'key', text: `${r.keys} ${kind}${r.keys === 1 || r.keyMinTier > 0 ? '' : 's'}` });
    }
    return parts;
  }

  private render(): void {
    const sim = this.controller.sim;
    const st = sim.dailyStatus();
    const total = BALANCE.dailyLogin.days.length;
    this.days.replaceChildren(
      ...Array.from({ length: total }, (_, i) => {
        const day = i + 1;
        const done = st.available ? day < st.day : day <= st.day;
        const today = day === st.day;
        const cls = ['daily-day', done ? 'daily-day--done' : '', today ? 'daily-day--today' : '', day === total ? 'daily-day--big' : ''].join(' ').trim();
        return h('li', { class: cls, 'data-testid': `daily-day-${day}` }, [
          h('span', { class: 'daily-label' }, [`Day ${day}`]),
          ...this.rewardParts(sim.dailyReward(day)).map((p) => h('span', { class: 'daily-reward' }, [icon(p.icon, 'icon daily-icon'), p.text])),
          ...(done ? [h('span', { class: 'daily-check', 'aria-label': 'claimed' }, ['Claimed'])] : []),
        ]);
      }),
    );
    const reset = formatDuration(Math.ceil(secondsUntilReset('daily', Date.now())));
    if (st.available) {
      setText(this.streakLine, st.broken ? 'You missed a day, so the streak starts again from day 1.' : st.streak > 1 ? `Streak: ${st.streak - 1} day${st.streak === 2 ? '' : 's'} so far.` : '');
      this.claimBtn.hidden = false;
      setText(this.claimBtn, `Claim day ${st.day}`);
    } else {
      setText(this.streakLine, `Claimed. ${st.streak}-day streak. Next reward in ${reset}.`);
      this.claimBtn.hidden = true;
    }
  }

  open(): void {
    this.render();
    this.modal.hidden = false;
    (this.claimBtn.hidden ? this.closeBtn : this.claimBtn).focus();
    window.clearInterval(this.timer);
    this.timer = window.setInterval(() => {
      if (this.isOpen) this.render();
    }, 30_000);
  }

  close(): void {
    this.modal.hidden = true;
    window.clearInterval(this.timer);
    this.controller.audio.play('ui');
  }

  private claim(): void {
    const claim = this.controller.claimDaily();
    if (!claim) {
      this.render();
      return;
    }
    const n = (v: Parameters<typeof formatNumber>[0]) => formatNumber(v, { notation: this.controller.settings.notation });
    const got: string[] = [];
    if (claim.gold.gt(0)) got.push(`${n(claim.gold)} gold`);
    if (claim.crystals > 0) got.push(`${claim.crystals} crystal${claim.crystals === 1 ? '' : 's'}`);
    for (const t of claim.keyTiers) got.push(CHEST_TIERS[t]?.keyName ?? 'a key');
    this.toast(`Day ${claim.day} reward: ${got.join(', ')}.`, 'good');
    this.render();
  }
}
