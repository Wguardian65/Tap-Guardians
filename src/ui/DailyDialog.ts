import { BALANCE } from '../config/balance';
import { CHEST_TIERS } from '../content/chests';
import { secondsUntilReset } from '../content/quests';
import { formatDuration, formatNumber } from '../core/format';
import type { GameController } from '../game/GameController';
import type { DailyReward } from '../simulation/GameSimulation';
import { chestArt } from './chestArt';
import { h, icon, setClass, setText, type El } from './dom';
import { essenceIcon } from './essenceIcon';
import { fillArtSlot, onPaintedArtReady } from './paintedArt';

type Toast = (message: string, tone?: 'info' | 'warn' | 'good') => void;

interface RewardPart {
  art: () => El;
  text: string;
}

/**
 * The daily login reward: a week of reward cards (claimed, today, still to come; day 7 is the grand chest), the
 * streak, and a countdown to the next reward. Claiming stamps today's card and bursts its rewards.
 */
export class DailyDialog {
  readonly modal: El;
  private readonly controller: GameController;
  private readonly toast: Toast;
  private readonly days: El;
  private readonly streakBadge: El;
  private readonly streakBar: El;
  private readonly streakLine: El;
  private readonly countdown: El;
  private readonly burst: El;
  private readonly calendar: El;
  private readonly calendarHead: El;
  private readonly claimBtn: HTMLButtonElement;
  private readonly closeBtn: HTMLButtonElement;
  private timer = 0;
  /** The day just claimed in this opening, for the stamp animation. */
  private justClaimed = 0;

  constructor(controller: GameController, toast: Toast) {
    this.controller = controller;
    this.toast = toast;
    this.days = h('ol', { class: 'daily-days', 'data-testid': 'daily-days' });
    this.streakBadge = h('span', { class: 'daily-streak-badge', 'data-testid': 'daily-streak-badge' });
    this.streakBar = h('span', { class: 'daily-week-fill' });
    this.streakLine = h('p', { class: 'daily-streak', 'aria-live': 'polite', 'data-testid': 'daily-streak' });
    this.countdown = h('span', { class: 'daily-countdown', 'data-testid': 'daily-next' });
    this.burst = h('div', { class: 'daily-burst', 'aria-live': 'polite', 'data-testid': 'daily-burst', hidden: '' });
    this.calendarHead = h('div', { class: 'cal-head' });
    this.calendar = h('ol', { class: 'cal-grid', 'data-testid': 'daily-calendar' });
    this.claimBtn = h('button', { class: 'buy-btn buy-btn--ready daily-claim', type: 'button', 'data-testid': 'daily-claim' }, ['Claim']);
    this.closeBtn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'daily-close' }, ['Close']);
    const hero = h('div', { class: 'daily-hero' }, [
      h('span', { class: 'daily-hero-art', 'aria-hidden': 'true' }),
      h('div', { class: 'daily-hero-text' }, [
        h('h2', { id: 'daily-title' }, ['Daily Rewards']),
        h('p', {}, ['Log in every day for a bigger reward. Day 7 opens the grand chest.']),
      ]),
      this.streakBadge,
    ]);
    // The art manifests load after the dialog is built, so the banner is filled again once they arrive.
    const banner = hero.firstElementChild as El;
    fillArtSlot(banner, 'daily', 'banner', '');
    onPaintedArtReady(() => {
      fillArtSlot(banner, 'daily', 'banner', '');
      if (this.isOpen) this.render();
    });
    const week = h('div', { class: 'daily-week' }, [
      h('span', { class: 'daily-week-track' }, [this.streakBar]),
      this.countdown,
    ]);
    const dialog = h('div', { class: 'dialog dialog--daily', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'daily-title' }, [
      hero,
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [
        this.days,
        week,
        this.streakLine,
        this.burst,
        h('section', { class: 'cal', 'aria-label': 'Login calendar' }, [this.calendarHead, this.calendar]),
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

  private fmt(v: Parameters<typeof formatNumber>[0]): string {
    return formatNumber(v, { notation: this.controller.settings.notation });
  }

  private rewardParts(r: DailyReward): RewardPart[] {
    const parts: RewardPart[] = [];
    if (r.gold.gt(0)) parts.push({ art: () => painted('gold', icon('gold', 'icon daily-art-icon')), text: this.fmt(r.gold) });
    if (r.crystals > 0) parts.push({ art: () => painted('crystal', icon('crystal', 'icon daily-art-icon')), text: `${r.crystals} Crystal${r.crystals === 1 ? '' : 's'}` });
    if (r.keys > 0) {
      const tier = CHEST_TIERS[r.keyMinTier];
      const kind = r.keyMinTier > 0 && tier ? `${tier.keyName}${r.keys === 1 ? '' : 's'}+` : `Key${r.keys === 1 ? '' : 's'}`;
      parts.push({ art: () => painted('key', icon('key', 'icon daily-art-icon')), text: `${r.keys} ${kind}` });
    }
    if (r.essence > 0) parts.push({ art: () => essenceIcon('essence-icon daily-art-icon'), text: `${r.essence} Essence` });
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
        const today = day === st.day && st.available;
        const grand = day === total;
        const reward = sim.dailyReward(day);
        const parts = this.rewardParts(reward);
        const state = done ? 'done' : today ? 'today' : 'later';
        const art = grand ? chestArt(CHEST_TIERS[Math.max(2, reward.keyMinTier)]?.id ?? 'golden', 'chest-art daily-grand-chest') : parts[0]?.art() ?? h('span');
        return h('li', { class: `daily-day daily-day--${state}${grand ? ' daily-day--grand' : ''}${day === this.justClaimed ? ' daily-day--stamped' : ''}`, 'data-testid': `daily-day-${day}` }, [
          h('span', { class: 'daily-label' }, [grand ? 'Day 7 · Grand chest' : `Day ${day}`]),
          h('span', { class: 'daily-art' }, [art]),
          h(
            'span',
            { class: 'daily-rewards' },
            parts.map((p, idx) => h('span', { class: 'daily-reward' }, [...(grand || idx > 0 ? [p.art()] : []), p.text])),
          ),
          ...(today ? [h('span', { class: 'daily-today-tag' }, ['Today'])] : []),
          ...(done ? [h('span', { class: 'daily-check', 'aria-label': 'claimed' }, [icon('chevronDown', 'icon daily-check-icon'), 'Claimed'])] : []),
        ]);
      }),
    );
    this.renderCalendar();
    const weekDay = st.available ? st.day - 1 : st.day;
    this.streakBar.style.width = `${Math.round((weekDay / total) * 100)}%`;
    setText(this.streakBadge, `${Math.max(0, st.available ? st.streak - 1 : st.streak)}`);
    this.streakBadge.title = 'Days in a row';
    this.streakBadge.setAttribute('aria-label', `${Math.max(0, st.available ? st.streak - 1 : st.streak)} days in a row`);
    setClass(this.streakBadge, 'is-hot', (st.available ? st.streak - 1 : st.streak) >= 3);
    setClass(this.streakBadge, 'is-empty', (st.available ? st.streak - 1 : st.streak) <= 0);
    const reset = formatDuration(Math.ceil(secondsUntilReset('daily', Date.now())));
    if (st.available) {
      setText(
        this.streakLine,
        st.broken ? 'You missed a day, so the week starts again from day 1.' : st.streak > 1 ? `${st.streak - 1} day${st.streak === 2 ? '' : 's'} in a row. Keep it going!` : 'Day 1 of a new week.',
      );
      setText(this.countdown, `Day ${st.day} of ${total}`);
      this.claimBtn.hidden = false;
      setText(this.claimBtn, `Claim day ${st.day}`);
    } else {
      setText(this.streakLine, `${st.streak}-day streak. Come back tomorrow for day ${(st.day % total) + 1}.`);
      setText(this.countdown, `Next reward in ${reset}`);
      this.claimBtn.hidden = true;
    }
  }

  /**
   * The 28-day calendar under the week: every claim fills one square (missed days never reset it), days 7, 14 and 21
   * add Realm Crystals and the last square gives a Vault Guardian.
   */
  private renderCalendar(): void {
    const sim = this.controller.sim;
    const cal = sim.calendarStatus();
    const st = sim.dailyStatus();
    const crystalDays = BALANCE.calendar.crystalDays;
    const prize = cal.prize.kind === 'guardian' ? cal.prize.name : `${cal.prize.amount} Vault Sigils`;
    this.calendarHead.replaceChildren(
      h('h3', {}, ['Login calendar']),
      h('p', {}, [`${cal.filled} of ${cal.days} days. Day ${cal.days}: `, h('b', {}, [prize]), '. Missing a day never resets it.']),
    );
    this.calendar.replaceChildren(
      ...Array.from({ length: cal.days }, (_, i) => {
        const day = i + 1;
        const filled = day <= cal.filled;
        const next = day === cal.nextDay && st.available;
        const last = day === cal.days;
        const crystals = crystalDays[day] ?? 0;
        const mark = last ? icon(cal.prize.kind === 'guardian' ? 'guardian' : 'shop', 'icon cal-icon') : crystals > 0 ? icon('crystal', 'icon cal-icon') : h('span', { class: 'cal-num' }, [String(day)]);
        return h(
          'li',
          {
            class: `cal-day${filled ? ' cal-day--done' : ''}${next ? ' cal-day--next' : ''}${last ? ' cal-day--prize' : ''}${crystals ? ' cal-day--bonus' : ''}`,
            'data-testid': `cal-day-${day}`,
            title: last ? `Day ${day}: ${prize}` : crystals ? `Day ${day}: ${crystals} Realm Crystals` : `Day ${day}`,
            'aria-label': `Day ${day}${filled ? ', claimed' : ''}${last ? `, ${prize}` : crystals ? `, ${crystals} Realm Crystals` : ''}`,
          },
          [mark],
        );
      }),
    );
  }

  open(): void {
    this.justClaimed = 0;
    this.burst.hidden = true;
    setText(this.closeBtn, 'Close');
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
    const day = this.controller.sim.dailyStatus().day;
    const reward = this.controller.sim.dailyStatus().reward;
    const claim = this.controller.claimDaily();
    if (!claim) {
      this.render();
      return;
    }
    this.justClaimed = day;
    const got: string[] = [];
    if (claim.gold.gt(0)) got.push(`${this.fmt(claim.gold)} gold`);
    if (claim.crystals > 0) got.push(`${claim.crystals} crystal${claim.crystals === 1 ? '' : 's'}`);
    if (claim.essence > 0) got.push(`${claim.essence} Evolution Essence`);
    for (const t of claim.keyTiers) got.push(CHEST_TIERS[t]?.keyName ?? 'a key');
    if (claim.calendar.crystals > 0) got.push(`${claim.calendar.crystals} calendar crystals`);
    const prize = claim.calendar.prize;
    if (prize) got.push(prize.kind === 'guardian' ? `the Vault Guardian ${prize.name}` : `${prize.amount} Vault Sigils`);
    this.burst.replaceChildren(
      h('span', { class: 'daily-burst-title' }, [`Day ${claim.day} claimed!`]),
      h(
        'span',
        { class: 'daily-burst-items' },
        this.rewardParts(reward).map((p, i) => h('span', { class: 'daily-burst-item', style: `--i:${i}` }, [p.art(), p.text])),
      ),
    );
    this.burst.hidden = false;
    this.toast(`Day ${claim.day} reward: ${got.join(', ')}.`, 'good');
    this.render();
    this.closeBtn.focus();
    setText(this.closeBtn, 'Done');
  }
}

/** A daily-reward picture: the painting at public/assets/ui/daily/<id>.webp when listed, else the given icon. */
function painted(id: string, fallback: El): El {
  const el = h('span', { class: 'daily-art-slot' });
  fillArtSlot(el, 'daily', id, fallback.outerHTML);
  return el;
}
