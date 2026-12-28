import { fillArtSlot } from '../paintedArt';
import { BALANCE } from '../../config/balance';
import { COMPANIONS } from '../../content/companions';
import type { MenuPlaceId } from '../../content/firstSteps';
import { comingUp } from '../../simulation/comingUp';
import { nextGoal, type GoalDef } from '../../content/goals';
import { secondsUntilReset } from '../../content/quests';
import { weekendBoundary } from '../../content/weekend';
import { formatDuration, formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { nativeApp } from '../../platform/native';
import { h, icon, setText, type El } from '../dom';
import type { IconName } from '../icons';

const isNativeApp = () => nativeApp() !== null;

/** Where a Today row's button goes. */
export type TodayTarget = 'daily' | 'event' | 'quests' | 'arcade' | 'arena' | 'rift' | 'guilds' | 'worldboss' | 'tower' | 'shop' | 'paths' | 'corruption' | 'reminders';

interface TodayRow {
  id: string;
  icon: IconName;
  title: string;
  detail: string;
  /** ready: something to do now; done: finished for today; wait: nothing to do yet; info: news only. */
  state: 'ready' | 'done' | 'wait' | 'info';
  go: TodayTarget | null;
  button?: string;
}

/** The menu place a row belongs to, for rows that wait until it opens. */
const PLACE_OF: Record<string, MenuPlaceId | undefined> = { present: 'event', arcade: 'arcade', arena: 'arena', raid: 'guilds', worldboss: 'worldboss' };

/** Extra rows from online features (Guild Raid, World Boss), loaded when the page opens. */
export interface TodayExtras {
  raidLeft: number | null;
  worldBoss: { title: string; detail: string; ready: boolean; done?: boolean; button?: string } | null;
}

/** The goal and how far along the player is, for the HUD banner and the Today page. */
export function goalFor(controller: GameController): { goal: GoalDef; value: number; left: number } | null {
  const s = controller.main.state;
  return nextGoal(
    {
      highestStage: s.highestStage,
      rebirths: s.rebirths,
      ascensions: s.ascensions,
      companions: COMPANIONS.filter((c) => (s.companions[c.id] ?? 0) > 0).length,
    },
    isNativeApp(),
  );
}

export function goalText(g: { goal: GoalDef; left: number }): string {
  const unit = g.goal.measure === 'stage' ? 'stage' : g.goal.measure === 'rebirths' ? 'Rebirth' : 'companion';
  return `${g.left.toLocaleString('en-US')} ${unit}${g.left === 1 ? '' : 's'} to go`;
}

/**
 * Today: everything that refreshes each day (or week) on one page, each with a button that goes there and a tick
 * once it is done, plus the next goal and any weekend boost.
 */
export class TodayPanel {
  readonly el: El;
  private readonly controller: GameController;
  private readonly go: (target: TodayTarget) => void;
  private readonly list: El;
  private readonly goal: El;
  private readonly summary: El;
  private readonly ring: El;
  private readonly boost: El;
  private readonly next: El;
  /** Whether a menu place is open yet: Today only lists places the player can reach. */
  private readonly placeOpen: (id: MenuPlaceId) => boolean;
  extras: TodayExtras = { raidLeft: null, worldBoss: null };
  /** The rows' kinds, states and buttons as last drawn. */
  private drawn = '';
  private nextDrawn = '';
  private readonly rowText = new Map<string, { title: El; detail: El }>();

  constructor(controller: GameController, go: (target: TodayTarget) => void, placeOpen: (id: MenuPlaceId) => boolean = () => true) {
    this.placeOpen = placeOpen;
    this.controller = controller;
    this.go = go;
    this.summary = h('div', { class: 'today-head-text' });
    this.ring = h('div', { class: 'today-ring', 'data-testid': 'today-summary', role: 'img' });
    this.boost = h('div', { class: 'today-boost', 'data-testid': 'today-boost', hidden: '' });
    this.goal = h('div', { class: 'today-goal', 'data-testid': 'today-goal' });
    this.next = h('section', { class: 'today-next', 'data-testid': 'today-next' });
    this.list = h('div', { class: 'today-list', 'data-testid': 'today-list' });
    this.el = h('div', { class: 'today' }, [h('section', { class: 'today-head' }, [this.ring, this.summary]), this.boost, this.list, this.next, this.goal]);
    this.list.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-go]');
      if (!btn) return;
      this.controller.audio.play('ui');
      this.go(btn.dataset.go as TodayTarget);
    });
    this.next.addEventListener('click', (e) => {
      if ((e.target as El).closest('button[data-go]')) this.go('reminders');
    });
    this.goal.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-go]');
      if (btn) this.go(btn.dataset.go as TodayTarget);
    });
  }

  rows(): TodayRow[] {
    const c = this.controller;
    const sim = c.main;
    const rows: TodayRow[] = [];
    const now = Date.now();
    const dayLeft = formatDuration(Math.ceil(secondsUntilReset('daily', now)));

    const daily = sim.dailyStatus();
    const cal = sim.calendarStatus();
    rows.push({
      id: 'daily',
      icon: 'daily',
      title: 'Daily reward',
      detail: daily.available ? `Day ${daily.day} of 7 · calendar day ${cal.nextDay} of ${cal.days}` : `Claimed · next in ${dayLeft}`,
      state: daily.available ? 'ready' : 'done',
      go: 'daily',
      button: 'Claim',
    });

    const season = sim.seasonEvent;
    if (season) {
      const ready = sim.seasonPresentReady;
      rows.push({
        id: 'present',
        icon: 'gift',
        title: `${season.event.shortName} ${season.event.gift.one}`,
        detail: ready ? season.event.giftWaiting : `Opened · next in ${dayLeft}`,
        state: ready ? 'ready' : 'done',
        go: 'event',
        button: 'Open',
      });
    }

    for (const period of ['daily', 'weekly'] as const) {
      const board = sim.questBoard(period);
      const claimed = board.filter((q) => q.claimed).length;
      const claimable = board.filter((q) => !q.claimed && q.progress >= q.quest.target).length;
      const done = claimed === board.length;
      rows.push({
        id: `quests-${period}`,
        icon: period === 'daily' ? 'journal' : 'flag',
        title: period === 'daily' ? 'Daily quests' : 'Weekly quests',
        detail: done
          ? `All ${board.length} done · new ones in ${formatDuration(Math.ceil(secondsUntilReset(period, now)))}`
          : `${claimed} of ${board.length} done${claimable ? ` · ${claimable} to claim` : ''}`,
        state: done ? 'done' : claimable ? 'ready' : 'wait',
        go: 'quests',
        button: claimable ? 'Claim' : 'View',
      });
    }

    const plays = Math.floor(sim.arcadeEnergy);
    rows.push({
      id: 'arcade',
      icon: 'arcade',
      title: 'Arcade',
      detail: plays > 0 ? `${plays} play${plays === 1 ? '' : 's'} ready` : `Next play in ${formatDuration(Math.ceil(sim.arcadeSecondsToNext))}`,
      state: plays > 0 ? 'ready' : 'wait',
      go: 'arcade',
      button: 'Play',
    });

    if (!sim.arenaLockReason()) {
      const left = sim.arenaFightsLeft();
      rows.push({
        id: 'arena',
        icon: 'arena',
        title: 'Arena',
        detail: left > 0 ? `${left} fight${left === 1 ? '' : 's'} left today` : `No fights left · back in ${dayLeft}`,
        state: left > 0 ? 'ready' : 'done',
        go: 'arena',
        button: 'Fight',
      });
    }

    if (c.riftUnlocked) {
      const open = c.dailyOpen;
      rows.push({
        id: 'rift',
        icon: 'corruption',
        title: 'Daily Rift',
        detail: open ? "Today's run is waiting" : `Done · next in ${dayLeft}`,
        state: open ? 'ready' : 'done',
        go: 'rift',
        button: 'Enter',
      });
    }

    if (this.extras.raidLeft !== null) {
      const left = this.extras.raidLeft;
      rows.push({
        id: 'raid',
        icon: 'guilds',
        title: 'Guild Raid',
        detail: left > 0 ? `${left} of ${BALANCE.raid.attemptsPerDay} attempts left today` : `No attempts left · back in ${dayLeft}`,
        state: left > 0 ? 'ready' : 'done',
        go: 'guilds',
        button: 'Attack',
      });
    }

    const wb = this.extras.worldBoss;
    if (wb) rows.push({ id: 'worldboss', icon: 'skull', title: wb.title, detail: wb.detail, state: wb.ready ? 'ready' : wb.done ? 'done' : 'info', go: 'worldboss', button: wb.button ?? 'Fight' });
    return rows.filter((r) => !PLACE_OF[r.id] || this.placeOpen(PLACE_OF[r.id]!));
  }

  /** The event's painted gift when there is one; the drawn icon otherwise. */
  private rowIcon(row: TodayRow): El {
    const slot = h('span', { class: 'today-icon' }, [icon(row.icon, 'icon')]);
    const season = row.id === 'present' ? this.controller.main.seasonEvent : null;
    if (season) fillArtSlot(slot, 'season', season.event.art.gift, slot.innerHTML);
    return slot;
  }

  /** Things ready to do right now, for the menu badge. */
  readyCount(): number {
    return this.rows().filter((r) => r.state === 'ready').length;
  }

  headline(): string {
    const ready = this.readyCount();
    return ready > 0 ? `${ready} ready` : 'All done';
  }

  update(): void {
    const order: Record<TodayRow['state'], number> = { ready: 0, wait: 1, info: 2, done: 3 };
    const rows = this.rows().sort((a, b) => order[a.state] - order[b.state]);
    const ready = rows.filter((r) => r.state === 'ready').length;
    const done = rows.filter((r) => r.state === 'done').length;
    const tracked = rows.filter((r) => r.state !== 'info').length;
    const pct = tracked > 0 ? Math.round((done / tracked) * 100) : 100;
    this.ring.style.setProperty('--p', `${pct}%`);
    this.ring.setAttribute('aria-label', `${done} of ${tracked} done`);
    this.ring.replaceChildren(h('b', {}, [`${done}/${tracked}`]), h('span', {}, ['done']));
    const reset = formatDuration(Math.ceil(secondsUntilReset('daily', Date.now())));
    this.summary.replaceChildren(
      h('h3', {}, [ready > 0 ? `${ready} ready to collect` : done === tracked ? 'All done for today' : 'Nothing to collect yet']),
      h('p', {}, [`New day in ${reset}`]),
    );
    // Rows are rebuilt only when their kind, state or button changes; countdowns are patched in place, so a tap
    // never lands on a button that was replaced a moment ago.
    const shape = rows.map((r) => `${r.id}:${r.state}:${r.go}:${r.button}`).join('|');
    if (shape !== this.drawn) {
      this.drawn = shape;
      this.rowText.clear();
      const groups: { title: string; states: TodayRow['state'][]; cls: string }[] = [
        { title: 'Ready now', states: ['ready'], cls: 'ready' },
        { title: 'Coming up', states: ['wait', 'info'], cls: 'later' },
        { title: 'Done today', states: ['done'], cls: 'done' },
      ];
      this.list.replaceChildren(
        ...groups
          .map((g) => ({ ...g, rows: rows.filter((r) => g.states.includes(r.state)) }))
          .filter((g) => g.rows.length > 0)
          .map((g) =>
            h('section', { class: `today-group today-group--${g.cls}` }, [
              h('h4', { class: 'today-group-title' }, [g.title, h('span', {}, [String(g.rows.length)])]),
              h(
                'ol',
                { class: 'today-rows' },
                g.rows.map((row) => {
                  const title = h('b', {}, [row.title]);
                  const detail = h('span', {}, [row.detail]);
                  this.rowText.set(row.id, { title, detail });
                  return h('li', { class: `today-row today-row--${row.state}`, 'data-testid': `today-${row.id}` }, [
                    this.rowIcon(row),
                    h('span', { class: 'today-text' }, [title, detail]),
                    row.state === 'done'
                      ? h('span', { class: 'today-tick', role: 'img', 'aria-label': 'Done' })
                      : row.go
                        ? h('button', { type: 'button', class: `today-btn${row.state === 'ready' ? ' today-btn--go' : ''}`, 'data-go': row.go, 'data-testid': `today-go-${row.id}` }, [row.button ?? 'Go'])
                        : h('span'),
                  ]);
                }),
              ),
            ]),
          ),
      );
    } else {
      for (const row of rows) {
        const refs = this.rowText.get(row.id);
        if (!refs) continue;
        setText(refs.title, row.title);
        setText(refs.detail, row.detail);
      }
    }

    const sim = this.controller.main;
    const until = formatDuration(Math.ceil((weekendBoundary(Date.now()) - Date.now()) / 1000));
    this.boost.hidden = false;
    this.boost.replaceChildren(
      icon('gold', 'icon'),
      sim.weekendActive
        ? h('span', {}, [h('b', {}, [`Weekend boost · ×${BALANCE.weekend.goldMultiplier} gold & chest keys`]), h('small', {}, [`Ends in ${until}`])])
        : h('span', {}, [h('b', {}, [`Weekend boost in ${until}`]), h('small', {}, [`×${BALANCE.weekend.goldMultiplier} gold & chest keys, plus the World Boss`])]),
    );
    this.boost.classList.toggle('today-boost--on', sim.weekendActive);

    this.drawNext();

    const g = goalFor(this.controller);
    if (!g) {
      this.goal.replaceChildren(h('h3', {}, ['Next goal']), h('p', {}, ['Every milestone reached. Keep climbing!']));
      return;
    }
    const goalPct = Math.max(0, Math.min(100, Math.floor((Math.min(g.value, g.goal.target) / g.goal.target) * 100)));
    this.goal.replaceChildren(
      h('h3', {}, ['Next goal']),
      h('p', { class: 'today-goal-title' }, [h('b', {}, [g.goal.label]), ` · ${g.goal.how}`]),
      h('div', { class: 'today-goal-bar' }, [h('span', { style: `width:${goalPct}%` })]),
      h('p', { class: 'today-goal-left' }, [goalText(g)]),
    );
  }

  /** Scrolls to what will be waiting, for a player about to stop. */
  showNext(): void {
    this.next.scrollIntoView({ block: 'center' });
  }

  /** What will be waiting next time: the next daily reward, gold earned while away and the next place to open. */
  private drawNext(): void {
    const c = this.controller;
    const up = comingUp(c.main);
    const n = (v: Parameters<typeof formatNumber>[0]) => formatNumber(v, { notation: c.settings.notation });
    const r = up.daily.reward;
    const reward = [
      r.gold.gt(0) ? `${n(r.gold)} gold` : '',
      r.crystals > 0 ? `${r.crystals} Realm Crystals` : '',
      r.keys > 0 ? `${r.keys} chest key${r.keys === 1 ? '' : 's'}` : '',
      r.essence > 0 ? `${r.essence} Essence` : '',
    ].filter(Boolean);
    const lines: { icon: IconName; title: string; detail: string }[] = [];
    // Today's own reward is already the first row while it is unclaimed.
    if (!up.daily.ready) lines.push({ icon: 'daily', title: `Tomorrow: ${reward.join(', ')}`, detail: `Day ${up.daily.day} of your daily rewards` });
    if (up.offline) lines.push({ icon: 'gold', title: `About ${n(up.offline.gold)} gold`, detail: `Earned for you over ${formatDuration(up.offline.seconds)} away` });
    if (up.unlock) lines.push({ icon: 'chevronUp', title: `${up.unlock.label} opens`, detail: `${up.unlock.stagesLeft} stage${up.unlock.stagesLeft === 1 ? '' : 's'} to go` });
    const remind = !!nativeApp()?.notify && !c.main.state.settings.reminders;
    const shape = JSON.stringify([lines, remind]);
    this.next.hidden = lines.length === 0;
    if (shape === this.nextDrawn) return;
    this.nextDrawn = shape;
    this.next.replaceChildren(
      h('h3', {}, ['Waiting for you next time']),
      h('ul', {}, lines.map((l) => h('li', {}, [icon(l.icon, 'icon'), h('span', {}, [h('b', {}, [l.title]), h('small', {}, [l.detail])])]))),
      ...(remind ? [h('button', { type: 'button', class: 'today-btn today-btn--go today-remind', 'data-go': 'reminders', 'data-testid': 'today-reminders' }, ['Remind me when it is ready'])] : []),
    );
  }
}
