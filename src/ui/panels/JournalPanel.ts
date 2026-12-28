import { REALM_STORIES, storyUnlockStage, storyUnlocked } from '../../content/realmStories';
import { REALMS } from '../../content/realms';
import { realmBackdropUrl } from '../monsterPortrait';
import { fillArtSlot } from '../paintedArt';
import { ACHIEVEMENTS, achievementProgress, isAchievementUnlocked, type AchievementDef } from '../../content/achievements';
import { COMPANIONS } from '../../content/companions';
import { secondsUntilReset, type QuestKind, type QuestPeriodId } from '../../content/quests';
import { SPECIALS, type SpecialKind } from '../../content/specials';
import { setMonsterPortrait } from '../monsterPortrait';
import { TITLES } from '../../content/titles';
import type { GameController } from '../../game/GameController';
import { h, icon, setClass, setText, type El } from '../dom';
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

interface FamilyRefs extends TaskRefs {
  key: string;
  tiers: AchievementDef[];
  pips: El[];
  /** The tier shown and claimed by the button: the first one not claimed yet. */
  current: AchievementDef;
}

/** A picture for each kind of quest, from the painted interface art. */
const QUEST_ART: Record<QuestKind, string> = {
  kills: 'journal/achievements/kills',
  taps: 'journal/achievements/taps',
  bosses: 'journal/achievements/bosses',
  specials: 'journal/achievements/specials',
  upgrades: 'skills/stats/tapDamage',
  weakPoints: 'skills/stats/critChance',
  furies: 'skills/stats/critDamage',
  parries: 'hud/shield',
  elites: 'combat',
  chests: 'key',
  arcade: 'menu-arcade',
};

/** The battle art behind each special monster. */
const SPECIAL_PORTRAIT: Record<SpecialKind, string> = {
  gildedMimic: 'gilded-mimic',
  crystalMimic: 'crystal-mimic',
  riftWalker: 'rift-walker',
  manaWraith: 'mana-wraith',
  timePhantom: 'time-phantom',
  relicKeeper: 'vault-keeper',
  mimicChest: 'mimic-chest',
};

export type JournalTab = 'quests' | 'achievements' | 'collection' | 'titles' | 'stories';

const TAB_LABEL: Record<JournalTab, string> = { quests: 'Quests', achievements: 'Achievements', collection: 'Collection', titles: 'Titles', stories: 'Stories' };
const PERIOD_LABEL: Record<QuestPeriodId, string> = { daily: 'Daily quests', weekly: 'Weekly quests' };
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

function formatCountdown(seconds: number): string {
  const total = Math.floor(seconds);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(1, minutes)}m`;
}

const familyOf = (def: AchievementDef): string => def.id.replace(/-\d+$/, '');
const tierOf = (def: AchievementDef): number => Number(def.id.match(/-(\d+)$/)?.[1] ?? 1);

/**
 * The Journal, in tabs: Quests (daily and weekly), Achievements (one card per family, I to III), the Collection and
 * Titles. Rows are built once and updated in place; a tab with something to claim gets a dot.
 */
export class JournalPanel {
  readonly el: El;
  private controller: GameController;
  private boards: Record<QuestPeriodId, { list: El; countdown: El; signature: string; rows: Map<string, TaskRefs> }>;
  private families: FamilyRefs[] = [];
  private achievementList: El;
  private achievementSummary: El;
  private readonly claimAll: HTMLButtonElement;
  private collection: Record<'companions' | 'specials', { count: El; total: number }>;
  private specialRows = new Map<string, { root: El; name: El; lore: El }>();
  private titleSummary: El;
  private titleList: El;
  private titleRows = new Map<string, { root: El; name: El; lore: El; art: El }>();
  private readonly tabs = new Map<JournalTab, HTMLButtonElement>();
  private readonly storyList: El;
  private readonly storySummary: El;
  /** Unlocked story ids last drawn; null until the first draw. */
  private storyKey: string | null = null;
  private readonly sections = new Map<JournalTab, El>();

  constructor(controller: GameController) {
    this.controller = controller;
    this.boards = {
      daily: this.makeBoard('daily'),
      weekly: this.makeBoard('weekly'),
    };

    this.achievementSummary = h('span', { 'data-testid': 'achievement-summary' });
    this.claimAll = h('button', { class: 'today-btn today-btn--go journal-claim-all', type: 'button', hidden: '', 'data-testid': 'achievements-claim-all' }, ['Claim all']) as HTMLButtonElement;
    this.claimAll.addEventListener('click', () => {
      this.controller.claimAllAchievements();
      this.update();
    });
    this.achievementList = h('div', { class: 'task-list', 'data-testid': 'achievement-list' });
    const byFamily = new Map<string, AchievementDef[]>();
    for (const def of ACHIEVEMENTS) {
      const key = familyOf(def);
      byFamily.set(key, [...(byFamily.get(key) ?? []), def]);
    }
    for (const [key, tiers] of byFamily) {
      tiers.sort((a, b) => tierOf(a) - tierOf(b));
      const refs = this.makeTask(tiers[0]!.name, tiers[0]!.description, `claim-ach-${key}`, {
        group: 'journal/achievements',
        id: key,
        svg: achievementFamilySvg(key),
        tier: 1,
      });
      const pips = tiers.map((t) => h('span', { class: 'journal-tier' }, [ROMAN[tierOf(t) - 1] ?? String(tierOf(t))]));
      if (pips.length > 1) refs.name.append(h('span', { class: 'journal-tiers', 'aria-hidden': 'true' }, pips));
      const family: FamilyRefs = { ...refs, key, tiers, pips, current: tiers[0]! };
      refs.root.dataset.family = key;
      refs.action.addEventListener('click', () => {
        this.controller.claimAchievement(family.current.id);
        this.update();
      });
      this.families.push(family);
      this.achievementList.append(refs.root);
    }

    this.collection = {
      companions: this.makeCount('Companions', COMPANIONS.length, 'collection-companions'),
      specials: this.makeCount('Special monsters', SPECIALS.length, 'collection-specials'),
    };
    const specialList = h('ul', { class: 'special-list journal-tiles', 'data-testid': 'special-list' });
    for (const special of SPECIALS) {
      const name = h('span', { class: 'node-name' });
      const lore = h('span', { class: 'node-hint' });
      const root = h('li', { class: 'special-row', 'data-special': special.id }, [h('div', { class: 'monster-portrait special-portrait', 'aria-hidden': 'true' }), h('div', { class: 'special-row-body' }, [name, lore])]);
      this.specialRows.set(special.id, { root, name, lore });
      specialList.append(root);
    }

    this.titleSummary = h('span', { class: 'collection-count', 'data-testid': 'titles-count' });
    this.titleList = h('ul', { class: 'special-list journal-tiles', 'data-testid': 'title-list' });
    for (const title of TITLES) {
      const name = h('span', { class: 'node-name' });
      const lore = h('span', { class: 'node-hint' });
      const art = artOrSvg('journal/titles', title.id, titleSvg(title.id), 'journal-row-art');
      const root = h('li', { class: 'special-row', 'data-title': title.id }, [art, h('div', { class: 'special-row-body' }, [name, lore])]);
      this.titleRows.set(title.id, { root, name, lore, art });
      this.titleList.append(root);
    }

    this.storySummary = h('span', { class: 'collection-count', 'data-testid': 'stories-count' });
    this.storyList = h('ol', { class: 'story-list', 'data-testid': 'story-list' });

    void loadPaintedArt();
    onPaintedArtReady(() => {
      this.storyKey = null;
      this.update();
    });

    const head = (title: string, aside: El): El => h('div', { class: 'journal-head' }, [h('h3', {}, [title]), aside]);
    this.sections.set(
      'quests',
      h('section', { class: 'equip-section journal-tab-section', 'data-testid': 'quests-section' }, [
        head(PERIOD_LABEL.daily, this.boards.daily.countdown),
        this.boards.daily.list,
        head(PERIOD_LABEL.weekly, this.boards.weekly.countdown),
        this.boards.weekly.list,
      ]),
    );
    this.sections.set(
      'achievements',
      h('section', { class: 'equip-section journal-tab-section', 'data-testid': 'achievements-section' }, [
        head('Achievements', this.achievementSummary),
        h('p', { class: 'shop-intro' }, ['Each card climbs from I to III. Rewards are Realm Crystals.']),
        this.claimAll,
        this.achievementList,
      ]),
    );
    this.sections.set(
      'collection',
      h('section', { class: 'equip-section journal-tab-section', 'data-testid': 'collection-section' }, [
        h('div', { class: 'journal-stats' }, Object.values(this.collection).map((c) => c.count)),
        head('Special monsters', h('span', {}, ['Rare finds in battle'])),
        specialList,
      ]),
    );
    this.sections.set(
      'titles',
      h('section', { class: 'equip-section journal-tab-section', 'data-testid': 'titles-section' }, [head('Titles', this.titleSummary), this.titleList]),
    );
    this.sections.set(
      'stories',
      h('section', { class: 'equip-section journal-tab-section', 'data-testid': 'stories-section' }, [
        head('Realm stories', this.storySummary),
        h('p', { class: 'shop-intro' }, ['Defeat each realm’s Realm Guardian to unlock its story.']),
        this.storyList,
      ]),
    );

    const tabBar = h('div', { class: 'equip-tabs journal-tabs', role: 'tablist', 'aria-label': 'Journal sections' });
    for (const id of this.sections.keys()) {
      const tab = h('button', { class: 'equip-tab', type: 'button', role: 'tab', 'data-journal-tab': id, 'data-testid': `journal-tab-${id}` }, [TAB_LABEL[id]]) as HTMLButtonElement;
      tab.addEventListener('click', () => {
        this.showTab(id);
        this.controller.audio.play('ui');
      });
      this.tabs.set(id, tab);
      tabBar.append(tab);
    }

    this.el = h('div', { class: 'journal-panel', 'data-testid': 'journal-panel' }, [tabBar, ...this.sections.values()]);
    this.showTab('quests');
  }

  /** Story cards: unlocked ones open to read, the rest say which Realm Guardian unlocks them. */
  private renderStories(): void {
    const best = this.controller.main.state.highestStage;
    const unlocked = REALM_STORIES.filter((st) => storyUnlocked(st.realmId, best));
    const key = unlocked.map((st) => st.realmId).join(',');
    if (key === this.storyKey) return;
    this.storyKey = key;
    setText(this.storySummary, `${unlocked.length} / ${REALM_STORIES.length}`);
    this.storyList.replaceChildren(
      ...REALM_STORIES.map((story) => {
        const realm = REALMS.find((r) => r.id === story.realmId);
        const open = storyUnlocked(story.realmId, best);
        const art = h('span', { class: 'story-art', 'aria-hidden': 'true' });
        fillArtSlot(art, 'stories', story.realmId, `<img src="${realmBackdropUrl(story.realmId)}" alt="" loading="lazy">`);
        if (!open) {
          return h('li', { class: 'story story--locked', 'data-testid': `story-${story.realmId}` }, [
            art,
            h('div', { class: 'story-head' }, [h('b', {}, [realm?.name ?? story.title]), h('span', {}, [`Defeat the Realm Guardian on stage ${storyUnlockStage(story.realmId)}`])]),
          ]);
        }
        return h('li', { class: 'story', 'data-testid': `story-${story.realmId}` }, [
          h('details', {}, [
            h('summary', {}, [art, h('div', { class: 'story-head' }, [h('b', {}, [story.title]), h('span', {}, [realm?.name ?? ''])])]),
            h('div', { class: 'story-text' }, story.paragraphs.map((p) => h('p', {}, [p]))),
          ]),
        ]);
      }),
    );
  }

  /** Opens the Stories tab with one story unfolded. */
  openStory(realmId: string): void {
    this.showTab('stories');
    this.renderStories();
    const card = this.storyList.querySelector<HTMLDetailsElement>(`[data-testid="story-${realmId}"] details`);
    if (card) {
      card.open = true;
      card.scrollIntoView({ block: 'nearest' });
    }
  }

  /** Shows one section of the Journal. */
  showTab(tab: JournalTab): void {
    for (const [id, btn] of this.tabs) {
      btn.setAttribute('aria-selected', String(id === tab));
      btn.classList.toggle('equip-tab--active', id === tab);
    }
    for (const [id, section] of this.sections) section.hidden = id !== tab;
    // Each portrait is a battle sheet to download, so they wait until somebody looks.
    if (tab === 'collection') {
      for (const special of SPECIALS) {
        const portrait = this.specialRows.get(special.id)?.root.querySelector<HTMLElement>('.special-portrait');
        if (portrait) setMonsterPortrait(portrait, SPECIAL_PORTRAIT[special.id]);
      }
    }
  }

  private makeBoard(period: QuestPeriodId) {
    return {
      list: h('div', { class: 'task-list', 'data-testid': `${period}-quests` }),
      countdown: h('span', { 'data-testid': `${period}-countdown` }),
      signature: '',
      rows: new Map<string, TaskRefs>(),
    };
  }

  private makeCount(label: string, total: number, testId: string) {
    const count = h('p', { class: 'collection-count journal-stat', 'data-testid': testId });
    setText(count, `${label}: 0 / ${total}`);
    return { count, total };
  }

  private makeTask(
    name: string,
    description: string,
    testId: string,
    painted?: { group: 'journal/achievements'; id: string; svg: string; tier: number },
  ): TaskRefs {
    const nameText = h('span', {}, [name]);
    const title = h('h3', { class: 'journal-card-title' }, [nameText]);
    const art = painted ? artOrSvg(painted.group, painted.id, painted.svg, `journal-row-art journal-row-art--badge journal-row-art--t${painted.tier}`) : undefined;
    const descEl = h('p', { class: 'journal-card-desc' }, [description]);
    const fill = h('span', { class: 'task-fill' });
    const bar = h('span', { class: 'task-bar' }, [fill]);
    const progress = h('span', { class: 'journal-card-count' });
    const rewardNum = h('span', {});
    const reward = h('span', { class: 'journal-chip' }, [icon('crystal', 'icon'), rewardNum]);
    const action = h('button', { class: 'companion-action', type: 'button', 'data-testid': testId }, ['Claim']) as HTMLButtonElement;
    const root = h('article', { class: `task-card journal-card ${art ? 'journal-card--art' : 'journal-card--plain'}` }, [
      ...(art ? [art] : []),
      title,
      reward,
      descEl,
      h('div', { class: 'journal-card-bar' }, [bar, progress]),
      action,
    ]);
    return { root, name: title, desc: descEl, fill, progress, reward: rewardNum, action, art };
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
    this.renderStories();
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
          refs.root.classList.replace('journal-card--plain', 'journal-card--art');
          refs.root.prepend(
            h('span', { class: 'journal-row-art journal-row-art--badge journal-row-art--quest is-painted', 'aria-hidden': 'true' }, [
              h('img', { src: `${import.meta.env.BASE_URL}assets/ui/${QUEST_ART[entry.quest.kind]}.webp`, alt: '', loading: 'lazy', draggable: 'false' }),
            ]),
          );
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
      setText(board.countdown, `Reset in ${formatCountdown(secondsUntilReset(period, now))}`);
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
    const ready: El[] = [];
    const going: El[] = [];
    const finished: El[] = [];
    for (const fam of this.families) {
      let readyTiers = 0;
      fam.tiers.forEach((def, i) => {
        const claimed = state.achievementsClaimed.includes(def.id);
        const isUnlocked = isAchievementUnlocked(def, state);
        if (isUnlocked) unlocked++;
        if (isUnlocked && !claimed) readyTiers++;
        const pip = fam.pips[i];
        if (pip) {
          setClass(pip, 'journal-tier--done', claimed);
          setClass(pip, 'journal-tier--ready', isUnlocked && !claimed);
        }
      });
      claimable.achievements += readyTiers;
      const current = fam.tiers.find((d) => !state.achievementsClaimed.includes(d.id)) ?? fam.tiers[fam.tiers.length - 1]!;
      fam.current = current;
      const allClaimed = fam.tiers.every((d) => state.achievementsClaimed.includes(d.id));
      const nameText = fam.name.firstElementChild;
      if (nameText) setText(nameText as El, current.name);
      setText(fam.desc, current.description);
      fam.action.dataset.achievement = current.id;
      this.paintTask(fam, {
        progress: achievementProgress(current, state),
        target: current.target,
        reward: current.crystals,
        claimed: allClaimed,
      });
      const tier = tierOf(current);
      if (fam.art) {
        fam.art.classList.remove('journal-row-art--t1', 'journal-row-art--t2', 'journal-row-art--t3');
        fam.art.classList.add(`journal-row-art--t${Math.min(3, tier)}`);
      }
      setClass(fam.root, 'journal-row--locked', !isAchievementUnlocked(current, state) && !allClaimed);
      (readyTiers > 0 ? ready : allClaimed ? finished : going).push(fam.root);
    }
    const order = [...ready, ...going, ...finished];
    if (order.some((el, i) => this.achievementList.children[i] !== el)) this.achievementList.replaceChildren(...order);
    this.claimAll.hidden = claimable.achievements < 2;
    setText(this.claimAll, `Claim all ${claimable.achievements}`);
    setText(this.achievementSummary, `${unlocked} of ${ACHIEVEMENTS.length} unlocked`);

    setClass(this.tabs.get('quests')!, 'equip-tab--ready', claimable.quests > 0);
    setClass(this.tabs.get('achievements')!, 'equip-tab--ready', claimable.achievements > 0);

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
    const earnedTitles: El[] = [];
    const lockedTitles: El[] = [];
    for (const title of TITLES) {
      const refs = this.titleRows.get(title.id);
      if (!refs) continue;
      const earned = state.titles.includes(title.id);
      setText(refs.name, earned ? title.name : 'Unknown title');
      setText(refs.lore, earned ? title.description : 'Earn it to reveal it.');
      setClass(refs.root, 'special-row--seen', earned);
      setClass(refs.root, 'journal-row--locked', !earned);
      (earned ? earnedTitles : lockedTitles).push(refs.root);
    }
    const titleOrder = [...earnedTitles, ...lockedTitles];
    if (titleOrder.some((el, i) => this.titleList.children[i] !== el)) this.titleList.replaceChildren(...titleOrder);
  }

  private paintTask(refs: TaskRefs, v: { progress: number; target: number; reward: number; claimed: boolean }): void {
    const done = v.progress >= v.target;
    setText(refs.progress, `${Math.min(v.progress, v.target).toLocaleString('en-US')} / ${v.target.toLocaleString('en-US')}`);
    setText(refs.reward, String(v.reward));
    refs.fill.style.width = `${Math.min(100, (v.progress / v.target) * 100)}%`;
    setClass(refs.root, 'task-card--done', done);
    setClass(refs.root, 'journal-card--done', done && !v.claimed);
    setClass(refs.root, 'task-card--claimed', v.claimed);
    setClass(refs.root, 'journal-card--claimed', v.claimed);
    // The button only shows when there is something to take.
    setText(refs.action, 'Claim');
    refs.action.disabled = v.claimed || !done;
    refs.action.style.display = done && !v.claimed ? '' : 'none';
  }
}
