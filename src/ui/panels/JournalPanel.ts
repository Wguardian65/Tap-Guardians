import { ACHIEVEMENTS, achievementProgress, isAchievementUnlocked } from '../../content/achievements';
import { COMPANIONS } from '../../content/companions';
import { secondsUntilReset, type QuestPeriodId } from '../../content/quests';
import { SPECIALS } from '../../content/specials';
import { TITLES } from '../../content/titles';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';
import { artOrSvg, loadPaintedArt, onPaintedArtReady } from '../paintedArt';
import { achievementFamilySvg, titleSvg } from '../paintedIcons';

interface TaskRefs {
  root: El;
  name: El;
  desc: El;
  fill: HTMLElement;
  progress: El;
  reward: El;
  action: HTMLButtonElement;
  art?: El;
}

const PERIOD_LABEL: Record<QuestPeriodId, string> = { daily: 'Daily quests', weekly: 'Weekly quests' };

function formatCountdown(seconds: number): string {
  const total = Math.floor(seconds);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(1, minutes)}m`;
}

/** Quests, achievements and the collection. Rows are built once per item and updated in place. */
export class JournalPanel {
  readonly el: El;
  private controller: GameController;
  private summary: El;
  private boards: Record<QuestPeriodId, { list: El; countdown: El; signature: string; rows: Map<string, TaskRefs> }>;
  private achievementRows = new Map<string, TaskRefs>();
  private achievementSummary: El;
  private collection: Record<'companions' | 'specials', { count: El; total: number }>;
  private specialRows = new Map<string, { root: El; name: El; lore: El }>();
  private titleSummary: El;
  private titleRows = new Map<string, { root: El; name: El; lore: El; art: El }>();

  constructor(controller: GameController) {
    this.controller = controller;
    this.summary = h('p', { class: 'panel-intro', 'data-testid': 'journal-summary' });
    this.boards = {
      daily: this.makeBoard('daily'),
      weekly: this.makeBoard('weekly'),
    };
    this.achievementSummary = h('p', { class: 'panel-intro', 'data-testid': 'achievement-summary' });
    const achievementList = h('div', { class: 'task-list', 'data-testid': 'achievement-list' });
    for (const def of ACHIEVEMENTS) {
      const familyKey = def.id.replace(/-\d+$/, '');
      const refs = this.makeTask(def.name, def.description, `claim-ach-${def.id}`, {
        group: 'journal/achievements',
        id: familyKey,
        svg: achievementFamilySvg(familyKey),
        tier: Number(def.id.match(/-(\d+)$/)?.[1] ?? 1),
      });
      refs.action.dataset.achievement = def.id;
      refs.action.addEventListener('click', () => {
        this.controller.claimAchievement(def.id);
        this.update();
      });
      this.achievementRows.set(def.id, refs);
      achievementList.append(refs.root);
    }

    this.collection = {
      companions: this.makeCount('Companions', COMPANIONS.length, 'collection-companions'),
      specials: this.makeCount('Special monsters', SPECIALS.length, 'collection-specials'),
    };
    const specialList = h('ul', { class: 'special-list', 'data-testid': 'special-list' });
    for (const special of SPECIALS) {
      const name = h('span', { class: 'node-name' });
      const lore = h('span', { class: 'node-hint' });
      const root = h('li', { class: 'special-row', 'data-special': special.id }, [h('div', { class: 'special-row-body' }, [name, lore])]);
      this.specialRows.set(special.id, { root, name, lore });
      specialList.append(root);
    }

    this.titleSummary = h('p', { class: 'collection-count', 'data-testid': 'titles-count' });
    const titleList = h('ul', { class: 'special-list', 'data-testid': 'title-list' });
    for (const title of TITLES) {
      const name = h('span', { class: 'node-name' });
      const lore = h('span', { class: 'node-hint' });
      const art = artOrSvg('journal/titles', title.id, titleSvg(title.id), 'journal-row-art');
      const root = h('li', { class: 'special-row', 'data-title': title.id }, [art, h('div', { class: 'special-row-body' }, [name, lore])]);
      this.titleRows.set(title.id, { root, name, lore, art });
      titleList.append(root);
    }

    void loadPaintedArt();
    onPaintedArtReady(() => this.update());

    this.el = h('div', { class: 'journal-panel', 'data-testid': 'journal-panel' }, [
      this.summary,
      h('section', { class: 'journal-section', 'data-testid': 'quests-section' }, [
        h('h3', {}, ['Quests']),
        this.boards.daily.countdown,
        this.boards.daily.list,
        this.boards.weekly.countdown,
        this.boards.weekly.list,
      ]),
      h('section', { class: 'journal-section', 'data-testid': 'achievements-section' }, [
        h('h3', {}, ['Achievements']),
        this.achievementSummary,
        achievementList,
      ]),
      h('section', { class: 'journal-section', 'data-testid': 'collection-section' }, [
        h('h3', {}, ['Collection']),
        ...Object.values(this.collection).map((c) => c.count),
        h('h4', {}, ['Special monsters']),
        specialList,
      ]),
      h('section', { class: 'journal-section', 'data-testid': 'titles-section' }, [
        h('h3', {}, ['Titles']),
        this.titleSummary,
        titleList,
      ]),
    ]);
  }

  private makeBoard(period: QuestPeriodId) {
    return {
      list: h('div', { class: 'task-list', 'data-testid': `${period}-quests` }),
      countdown: h('p', { class: 'panel-intro', 'data-testid': `${period}-countdown` }),
      signature: '',
      rows: new Map<string, TaskRefs>(),
    };
  }

  private makeCount(label: string, total: number, testId: string) {
    const count = h('p', { class: 'collection-count', 'data-testid': testId });
    setText(count, `${label}: 0 / ${total}`);
    return { count, total };
  }

  private makeTask(
    name: string,
    description: string,
    testId: string,
    painted?: { group: 'journal/achievements'; id: string; svg: string; tier: number },
  ): TaskRefs {
    const nameText = h('h3', {}, [name]);
    const art = painted ? artOrSvg(painted.group, painted.id, painted.svg, `journal-row-art journal-row-art--badge journal-row-art--t${painted.tier}`) : undefined;
    const nameEl = h('div', { class: 'companion-head' }, [nameText]);
    const descEl = h('p', { class: 'companion-lore' }, [description]);
    const fill = h('span', { class: 'task-fill' });
    const bar = h('span', { class: 'task-bar' }, [fill]);
    const progress = h('span', { class: 'node-level' });
    const reward = h('span', { class: 'companion-cost' });
    const action = h('button', { class: 'companion-action', type: 'button', 'data-testid': testId }, ['Claim']) as HTMLButtonElement;
    const root = h('article', { class: 'companion-card task-card' }, [
      ...(art ? [art] : []),
      h('div', { class: 'companion-body' }, [nameEl, descEl, bar, h('div', { class: 'task-meta' }, [progress, reward])]),
      action,
    ]);
    return { root, name: nameText, desc: descEl, fill, progress, reward, action, art };
  }

  /** Quests and achievements that are finished and waiting to be claimed. */
  claimableCount(): number {
    const sim = this.controller.sim;
    let count = 0;
    for (const period of ['daily', 'weekly'] as const) {
      for (const entry of sim.questBoard(period)) {
        if (entry.progress >= entry.quest.target && !entry.claimed) count++;
      }
    }
    for (const def of ACHIEVEMENTS) {
      if (isAchievementUnlocked(def, sim.state) && !sim.state.achievementsClaimed.includes(def.id)) count++;
    }
    return count;
  }

  /** A short line for the screen header: how many rewards are waiting. */
  headline(): string {
    const n = this.claimableCount();
    return n > 0 ? `${n} to claim` : 'Nothing to claim';
  }

  update(): void {
    const c = this.controller;
    const now = Date.now();
    const state = c.sim.state;

    const claimable = { quests: 0, achievements: 0 };
    for (const period of ['daily', 'weekly'] as const) {
      const board = this.boards[period];
      const entries = c.sim.questBoard(period);
      const signature = entries.map((e) => e.quest.id).join('|');
      if (board.signature !== signature) {
        board.signature = signature;
        board.rows.clear();
        board.list.replaceChildren();
        for (const entry of entries) {
          const refs = this.makeTask(entry.quest.name, entry.quest.description, `claim-quest-${entry.quest.id}`);
          refs.action.dataset.quest = entry.quest.id;
          refs.action.dataset.period = period;
          refs.action.addEventListener('click', () => {
            c.claimQuest(period, entry.quest.id);
            this.update();
          });
          board.rows.set(entry.quest.id, refs);
          board.list.append(refs.root);
        }
      }
      setText(board.countdown, `${PERIOD_LABEL[period]} reset in ${formatCountdown(secondsUntilReset(period, now))}.`);
      for (const entry of entries) {
        const refs = board.rows.get(entry.quest.id);
        if (!refs) continue;
        const done = entry.progress >= entry.quest.target;
        this.paintTask(refs, {
          progress: entry.progress,
          target: entry.quest.target,
          reward: entry.quest.crystals,
          claimed: entry.claimed,
        });
        if (done && !entry.claimed) claimable.quests++;
      }
    }

    let unlocked = 0;
    for (const def of ACHIEVEMENTS) {
      const refs = this.achievementRows.get(def.id);
      if (!refs) continue;
      const claimed = state.achievementsClaimed.includes(def.id);
      const ready = isAchievementUnlocked(def, state);
      if (ready) unlocked++;
      if (ready && !claimed) claimable.achievements++;
      this.paintTask(refs, {
        progress: achievementProgress(def, state),
        target: def.target,
        reward: def.crystals,
        claimed,
      });
      setClass(refs.root, 'journal-row--locked', !ready);
    }
    setText(this.achievementSummary, `${unlocked} of ${ACHIEVEMENTS.length} unlocked. Achievement rewards are paid in Realm Crystals.`);

    setText(this.summary, `Claimable: ${claimable.quests} quest${claimable.quests === 1 ? '' : 's'} and ${claimable.achievements} achievement${claimable.achievements === 1 ? '' : 's'}.`);

    const counts = {
      companions: Object.keys(state.companions).length,
      specials: state.specialsSeen.length,
    };
    for (const key of Object.keys(this.collection) as (keyof typeof this.collection)[]) {
      const label = { companions: 'Companions', specials: 'Special monsters' }[key];
      setText(this.collection[key].count, `${label}: ${counts[key]} / ${this.collection[key].total}`);
    }
    for (const special of SPECIALS) {
      const refs = this.specialRows.get(special.id);
      if (!refs) continue;
      const seen = state.specialsSeen.includes(special.id);
      setText(refs.name, seen ? special.name : 'Unknown special');
      setText(refs.lore, seen ? special.reward : 'Defeat one to reveal it.');
      setClass(refs.root, 'special-row--seen', seen);
    }

    setText(this.titleSummary, `Earned: ${state.titles.length} / ${TITLES.length}`);
    for (const title of TITLES) {
      const refs = this.titleRows.get(title.id);
      if (!refs) continue;
      const earned = state.titles.includes(title.id);
      setText(refs.name, earned ? title.name : 'Unknown title');
      setText(refs.lore, earned ? title.description : 'Earn it to reveal it.');
      setClass(refs.root, 'special-row--seen', earned);
      setClass(refs.root, 'journal-row--locked', !earned);
    }
  }

  private paintTask(
    refs: TaskRefs,
    v: { progress: number; target: number; reward: number; claimed: boolean },
  ): void {
    const done = v.progress >= v.target;
    setText(refs.progress, `${Math.min(v.progress, v.target).toLocaleString('en-US')} / ${v.target.toLocaleString('en-US')}`);
    setText(refs.reward, `${v.reward} crystal${v.reward === 1 ? '' : 's'}`);
    refs.fill.style.width = `${Math.min(100, (v.progress / v.target) * 100)}%`;
    setClass(refs.root, 'task-card--done', done);
    setClass(refs.root, 'task-card--claimed', v.claimed);
    const label = v.claimed ? 'Claimed' : done ? 'Claim' : 'In progress';
    setText(refs.action, label);
    refs.action.disabled = v.claimed || !done;
  }
}

