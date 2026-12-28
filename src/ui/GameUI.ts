import { rebirthDamageMultiplier } from '../systems/modifiers';
import { haptic, hapticsEnabled, nativeApp, setHapticsEnabled } from '../platform/native';
import { leagueOf } from '../content/arena';
import { BESTIARY_RANKS } from '../content/bestiary';
import { getMonsterDef } from '../content/monsters';
import { essenceIcon } from './essenceIcon';
import { evolutionTierDef, evolvedForm } from '../content/evolutions';
import { BALANCE } from '../config/balance';
import { ABILITIES } from '../content/abilities';
import { abilityStatsAt } from '../systems/abilities';
import { COMPANIONS, companionPortraitUrl } from '../content/companions';
import { canRecruit, companionRecruitCost } from '../systems/companions';
import { corruptionTier, romanTier } from '../content/corruption';
import { realmForStage, REALMS } from '../content/realms';
import { Decimal } from '../core/bignum';
import { formatDuration, formatNumber, formatPercent, type Notation } from '../core/format';
import { BUY_MODES, isRealmGuardianStage, type BuyMode } from '../economy/formulas';
import type { GameController } from '../game/GameController';
import type { OfflineReport, SimEvents } from '../simulation/GameSimulation';
import type { BarrierKind, MonsterState, Settings } from '../simulation/state';
import { MUSIC_STYLES, VOICINGS, isMusicStyleId, isMusicTrackId } from '../audio/musicStyles';
import { RECORDINGS, RECORDING_IDS, isRecordingId, type RecordingId } from '../audio/recordings';
import { SONGS, SONG_IDS, isSongId, type SongId } from '../audio/songs';
import { TAP_SOUNDS, isTapSound } from '../audio/tapSounds';
import { ScreenOverlay } from './ScreenOverlay';
import { RiftUI } from './rift/RiftUI';
import { RIFT_STAGES } from '../content/rift';
import type { IconName } from './icons';
import { h, icon, setClass, setText, type El } from './dom';
import { AbilitiesPanel } from './panels/AbilitiesPanel';
import { CompanionsPanel } from './panels/CompanionsPanel';
import { EquipmentPanel } from './panels/EquipmentPanel';
import { GuardiansPanel, StarterPicker } from './GuardiansPanel';
import { GiftCodePanel } from './GiftCodePanel';
import { PathsPanel } from './panels/PathsPanel';
import { BestiaryPanel } from './panels/BestiaryPanel';
import { CorruptionPanel } from './panels/CorruptionPanel';
import { JournalPanel } from './panels/JournalPanel';
import { ShopPanel } from './panels/ShopPanel';
import { SeasonPanel } from './panels/SeasonPanel';
import { activeSeasonEvent } from '../content/seasons';
import { getRaidBoss } from '../content/raids';
import { ArcadePanel } from './panels/ArcadePanel';
import { ArcadeOverlay } from './ArcadeOverlay';
import { ArenaOverlay } from './ArenaOverlay';
import { VaultOverlay } from './VaultOverlay';
import { Tutorial, type TutorialHost } from './Tutorial';
import { CloudPanel } from './CloudPanel';
import { DailyDialog } from './DailyDialog';
import { ReportDialog } from './ReportDialog';
import { LeaderboardPanel } from './panels/LeaderboardPanel';
import { GuildPanel } from './panels/GuildPanel';
import { cloudEnv } from '../cloud/supabase';
import { getCharacter, DEFAULT_CHARACTER } from '../content/characters';
import { ensureGearHdImages, equippedGearIds } from '../rendering/art/gearHd';
import { drawGuardianPortrait, loadoutForGuardian } from '../rendering/art/guardianArt';
import { ensureGuardianHdImage } from '../rendering/art/guardianHd';
import { TowerPanel } from './panels/TowerPanel';
import { ACHIEVEMENTS } from '../content/achievements';
import { DAILY_QUESTS, WEEKLY_QUESTS } from '../content/quests';
import { getSpecialDef } from '../content/specials';
import { CHEST_TIERS } from '../content/chests';
import { bossAdvice } from '../simulation/advice';
import { goalList, type GoalDef } from '../content/goals';
import { ELITE_TRAIT_INFO, FLOW_TIPS } from '../content/battleFlow';
import { MENU_PLACE_LABEL, type FirstStepId, type MenuPlaceId } from '../content/firstSteps';
import type { FirstStepReward } from '../simulation/GameSimulation';
import { comingUp, restHintDue } from '../simulation/comingUp';
import { askForReview } from '../platform/review';
import { isTester, setTester } from '../cloud/audience';
import { Celebration } from './Celebration';
import { monsterPortrait } from './monsterPortrait';
import { REALM_STORIES, storyUnlockStage } from '../content/realmStories';
import { WorldBossPanel } from './panels/WorldBossPanel';
import { setReminders, startReminders } from '../game/reminders';
import { getWorldBoss, worldBossFor, worldBossWeekend } from '../content/worldBoss';
import { TodayPanel, goalFor, goalText, type TodayExtras, type TodayTarget } from './panels/TodayPanel';
import { RARITIES } from '../content/equipment';
import { rarityFx } from '../content/rarityFx';
import { formatBonus, STAT_INFO } from '../content/stats';
import { bestUpgrades, itemName } from '../systems/equipment';
import { skillPointsForRebirth } from '../systems/progression';
import { gearThumb } from './gearThumb';
import { chestArt } from './chestArt';
import { fillArtSlot, loadPaintedArt, onPaintedArtReady } from './paintedArt';
import type { Item } from '../simulation/state';
import { TOWER_FLOORS, TOWER_FINALES, getTowerModeDef } from '../content/tower';
import { getTitleDef } from '../content/titles';
import { getExclusiveCosmetic } from '../content/cosmetics';
import type { BannerKind, UiBridge, UiLayout } from './UiBridge';

interface TabDef {
  id: string;
  label: string;
  icon: IconName;
}

type SettingsTab = 'account' | 'sound' | 'gameplay' | 'more';
const SETTINGS_TABS: SettingsTab[] = ['account', 'sound', 'gameplay', 'more'];
const SETTINGS_TAB_LABEL: Record<SettingsTab, string> = { account: 'Account', sound: 'Sound', gameplay: 'Gameplay', more: 'More' };

const TABS: TabDef[] = [
  { id: 'guardian', label: 'Guardian', icon: 'guardian' },
  { id: 'companions', label: 'Companions', icon: 'companions' },
  { id: 'equipment', label: 'Equipment', icon: 'equipment' },
  { id: 'paths', label: 'Skills', icon: 'paths' },
  { id: 'tower', label: 'Tower', icon: 'tower' },
];

interface HubDef {
  id: MenuPlaceId;
  /** The menu section the tile sits in. */
  group: HubGroup;
  label: string;
  icon: IconName;
  /** Why the page cannot be opened yet; null when it can. */
  locked: string | null;
}

type HubGroup = 'daily' | 'compete' | 'more';
const HUB_GROUPS: { id: HubGroup; title: string }[] = [
  { id: 'daily', title: 'Every day' },
  { id: 'compete', title: 'Compete' },
  { id: 'more', title: 'Collect' },
];

/**
 * The menu, in three short sections. The daily reward has no tile of its own: it opens by itself once a day and sits
 * first on Today. Today and the endgame (Corruption) are full-width rows; everything else is three to a row.
 */
const HUB_ITEMS: HubDef[] = [
  { id: 'today', group: 'daily', label: 'Today', icon: 'daily', locked: null },
  { id: 'event', group: 'daily', label: MENU_PLACE_LABEL.event, icon: 'gift', locked: null },
  { id: 'worldboss', group: 'daily', label: 'World Boss', icon: 'skull', locked: cloudEnv() ? null : 'Needs online accounts' },
  { id: 'arcade', group: 'daily', label: 'Arcade', icon: 'arcade', locked: null },
  { id: 'arena', group: 'compete', label: 'Arena', icon: 'arena', locked: null },
  { id: 'guilds', group: 'compete', label: 'Guilds', icon: 'guilds', locked: cloudEnv() ? null : 'Needs online accounts' },
  { id: 'ranks', group: 'compete', label: 'Leaderboard', icon: 'flag', locked: cloudEnv() ? null : 'Needs online accounts' },
  { id: 'journal', group: 'more', label: 'Journal', icon: 'journal', locked: null },
  { id: 'bestiary', group: 'more', label: 'Bestiary', icon: 'bestiary', locked: null },
  { id: 'shop', group: 'more', label: 'Shop', icon: 'shop', locked: null },
  { id: 'corruption', group: 'more', label: 'Corruption', icon: 'corruption', locked: null },
];

const BARRIER_NOUN: Record<BarrierKind, string> = { crystal: 'crystal', seal: 'seal', shadow: 'shadow' };

/** CSS frame class for each exclusive portrait border. */
const PORTRAIT_BORDER_CLASS: Record<string, string> = {
  'eternity-border': 'portrait-frame--eternity',
  'frostfall-border': 'portrait-frame--frostfall',
  'moonrise-border': 'portrait-frame--moonrise',
  'gladiator-border': 'portrait-frame--gladiator',
  'pantheon-border': 'portrait-frame--pantheon',
  'laurel-border': 'portrait-frame--laurel',
  'founder-border': 'portrait-frame--founder',
};

/** The first steps the tutorial teaches. */
const LESSON_STEPS: FirstStepId[] = ['level', 'hire', 'boss', 'chest'];

const MAX_TOASTS = 2;
const TOAST_VISIBLE_MS = 2600;

/**
 * The accessible HTML/CSS interface layered over the Phaser battlefield. It only reads simulation
 * state and calls controller actions; it never mutates game state directly.
 */
export class GameUI implements UiBridge {
  private root: El;
  private shell: El;
  private top!: El;
  private bottom!: El;
  private layoutListeners: (() => void)[] = [];
  private refs: Record<string, El> = {};
  /** Codex entries (item:rarity) found for the first time since the last chest reveal. */
  private newCodex = new Set<string>();
  /** Skill-point total last announced by the Rebirth heads-up. */
  private rebirthNudgeAt = 0;
  /** When the last chest reminder was shown (ms), to keep them occasional. */
  private chestNudgeAt = 0;
  private companionNudgeAt = 0;
  /** Boss losses on the current stage, for the advice after a loss. */
  private bossFails = { stage: 0, count: 0 };
  /** When the main run last reached a new best stage (ms since epoch), to tell a stalled run. */
  private bestStageAt = Date.now();
  private lastAdvice = { kind: '', at: 0 };
  private readonly cloudPanel: CloudPanel | null;
  /** Boss uid the missed-parry hint was last shown for. */
  private lastTellToast = -1;
  private tutorial!: Tutorial;
  private readonly celebration = new Celebration(() => Object.values(this.screens).some((screen) => screen.isOpen));
  /** The last boss faced, for the first-boss celebration. */
  private lastBossMet: { id: string; name: string } | null = null;
  /** The first rare item, celebrated once the chest window closes. */
  private firstRare: Item | null = null;
  private rarePaid = false;
  /** When this visit began (ms since epoch), for the "good place to stop" hint. */
  private visitAt = Date.now();
  private dressEventTile: () => void = () => undefined;
  private hubNew: Partial<Record<MenuPlaceId, El>> = {};
  /** Browser tests use every menu place from a fresh save; `?newplayer` shows the menu a new player gets. */
  private readonly wholeMenu = import.meta.env.MODE === 'e2e' && !new URLSearchParams(location.search).has('newplayer');
  private portraitKey = '';
  private activeTab = 'guardian';
  private panelExpanded = false;
  private hudHidden = false;
  private hubSubs: Record<string, El> = {};
  private bannerTimer: number | null = null;
  private lastFrame = 0;
  private hpPercent = -1;
  private controller: GameController;
  private companionsPanel: CompanionsPanel;
  private abilitiesPanel: AbilitiesPanel;
  private equipmentPanel: EquipmentPanel;
  private pathsPanel: PathsPanel;
  private journalPanel: JournalPanel;
  private bestiaryPanel: BestiaryPanel;
  private bestiaryScreen: ScreenOverlay;
  private corruptionPanel: CorruptionPanel;
  /**
   * Small news gathered for a few seconds and announced together, so a new player isn't buried in toasts (a phone
   * playtest saw 26 in five minutes): Bestiary pages and ranks in one toast, achievements and quests in another.
   */
  private news = { pages: [] as string[], ranks: [] as string[], achievements: [] as string[], quests: [] as string[] };
  private newsTimer = 0;
  private corruptionScreen: ScreenOverlay;
  private towerPanel: TowerPanel;
  private arcadePanel: ArcadePanel;
  private arcadeOverlay: ArcadeOverlay;
  private arenaOverlay: ArenaOverlay;
  private vaultOverlay: VaultOverlay;
  private equipmentScreen: ScreenOverlay;
  private readonly guardiansPanel: GuardiansPanel;
  private readonly guardiansScreen: ScreenOverlay;
  private readonly starterPicker: StarterPicker;
  private readonly giftCodePanel: GiftCodePanel | null;
  /** Guardians owned at the last check, to announce new ones. Null until the first check. */
  private ownedGuardians: Set<string> | null = null;
  private guardianCheckAt = 0;
  /** When Level up became affordable (0 when it is not), for the nudge. */
  private levelUpReadySince = 0;
  private pathsScreen: ScreenOverlay;
  private journalScreen: ScreenOverlay;
  private arcadeScreen: ScreenOverlay;
  private shopScreen: ScreenOverlay;
  private readonly seasonPanel: SeasonPanel;
  private readonly seasonScreen: ScreenOverlay;
  private readonly dailyDialog: DailyDialog;
  private readonly reportDialog: ReportDialog | null;
  private readonly leaderboardPanel: LeaderboardPanel;
  private readonly leaderboardScreen: ScreenOverlay;
  private readonly guildPanel: GuildPanel;
  private readonly guildScreen: ScreenOverlay;
  private readonly towerScreen: ScreenOverlay;
  private riftUI!: RiftUI;
  private simUnsubs: (() => void)[] = [];
  /** The daily reward opens by itself once per visit, after any welcome-back message. */
  private dailyShown = false;
  private skillsUnlocked: boolean | null = null;
  private journalNavAt = 0;
  private shopPanel: ShopPanel;
  private readonly todayPanel: TodayPanel;
  private readonly todayScreen: ScreenOverlay;
  private readonly worldBossPanel: WorldBossPanel;
  private readonly worldBossScreen: ScreenOverlay;
  /** The goal shown in the HUD banner last frame, to announce when it is reached. */
  private shownGoal: string | null = null;
  private abilityRefs: Record<string, { btn: El; sub: El; fill: El; lv: El }> = {};

  constructor(shell: El, controller: GameController) {
    this.shell = shell;
    this.controller = controller;
    void loadPaintedArt();
    onPaintedArtReady(() => {
      // Swap late-loaded HUD / portrait art without rebuilding the tree.
      const s = this.controller.sim.state;
      if (this.refs.changeHero) this.applyPortraitBorder(this.refs.changeHero, s.cosmetics.profileBorder);
    });
    this.cloudPanel = controller.cloud ? new CloudPanel(controller.cloud, (message, tone) => this.toast(message, tone), () => controller.saveNow()) : null;
    this.giftCodePanel = controller.giftCodes ? new GiftCodePanel(controller, (message, tone) => this.toast(message, tone)) : null;
    this.companionsPanel = new CompanionsPanel(controller);
    this.abilitiesPanel = new AbilitiesPanel(controller);
    this.equipmentPanel = new EquipmentPanel(controller, () => this.guardiansScreen.open());
    this.guardiansPanel = new GuardiansPanel(controller);
    this.guardiansScreen = new ScreenOverlay({ id: 'guardians', title: 'Guardians' }, this.guardiansPanel.el, {
      onOpen: () => this.guardiansPanel.open(),
      onClose: () => this.guardiansPanel.close(),
    });
    this.starterPicker = new StarterPicker(controller, () => this.offerTutorial());
    this.pathsPanel = new PathsPanel(controller, () => this.openRebirth());
    this.equipmentScreen = new ScreenOverlay({ id: 'equipment', title: 'Equipment' }, this.equipmentPanel.el, { onOpen: () => this.equipmentPanel.update() });
    this.pathsScreen = new ScreenOverlay({ id: 'paths', title: 'Rebirth & Skills' }, this.pathsPanel.el, {
      onOpen: () => {
        this.pathsPanel.closeDetail();
        this.pathsPanel.update();
      },
    });
    // Level-up card sits on the screen shell, not in the scrolling body, so it does not move.
    this.pathsScreen.el.append(this.pathsPanel.detail);
    this.journalPanel = new JournalPanel(controller);
    this.bestiaryPanel = new BestiaryPanel(controller);
    this.bestiaryScreen = new ScreenOverlay({ id: 'bestiary', title: 'Bestiary' }, this.bestiaryPanel.el, { onOpen: () => this.bestiaryPanel.update() });
    this.corruptionPanel = new CorruptionPanel(controller);
    this.corruptionScreen = new ScreenOverlay({ id: 'corruption', title: 'Corruption' }, this.corruptionPanel.el, { onOpen: () => this.corruptionPanel.onOpen() });
    this.arcadeOverlay = new ArcadeOverlay(controller);
    this.arenaOverlay = new ArenaOverlay(controller);
    this.vaultOverlay = new VaultOverlay(controller);
    this.arcadePanel = new ArcadePanel(controller, (kind) => this.arcadeOverlay.open(kind));
    this.shopPanel = new ShopPanel(controller, () => this.openVault());
    this.journalScreen = new ScreenOverlay({ id: 'journal', title: 'Journal' }, this.journalPanel.el, { onOpen: () => this.journalPanel.update() });
    this.arcadeScreen = new ScreenOverlay({ id: 'arcade', title: 'Arcade' }, this.arcadePanel.el, { onOpen: () => this.arcadePanel.update() });
    this.shopScreen = new ScreenOverlay({ id: 'shop', title: 'Shop' }, this.shopPanel.el, { onOpen: () => this.shopPanel.update() });
    this.seasonPanel = new SeasonPanel(controller);
    this.seasonScreen = new ScreenOverlay({ id: 'event', title: activeSeasonEvent(Date.now())?.name ?? 'Event' }, this.seasonPanel.el, {
      onOpen: () => this.seasonPanel.update(),
    });
    this.dailyDialog = new DailyDialog(controller, (message, tone) => this.toast(message, tone));
    this.worldBossPanel = new WorldBossPanel(controller, {
      openSettings: () => {
        this.worldBossScreen.close();
        this.openSettings('account');
      },
      onFight: () => this.worldBossScreen.close(),
    });
    this.worldBossScreen = new ScreenOverlay({ id: 'worldboss', title: 'World Boss' }, this.worldBossPanel.el, { onOpen: () => void this.worldBossPanel.update() });
    this.todayPanel = new TodayPanel(controller, (target) => this.goFromToday(target), (id) => this.menuOpen(id));
    this.todayScreen = new ScreenOverlay({ id: 'today', title: 'Today' }, this.todayPanel.el, {
      onOpen: () => {
        this.todayPanel.update();
        void this.loadTodayExtras();
      },
    });
    this.reportDialog = controller.cloud ? new ReportDialog(controller, (message, tone) => this.toast(message, tone)) : null;
    this.leaderboardPanel = new LeaderboardPanel(controller, () => {
      this.leaderboardScreen.close();
      this.openSettings('account');
    });
    this.leaderboardScreen = new ScreenOverlay({ id: 'ranks', title: 'Leaderboard' }, this.leaderboardPanel.el, { onOpen: () => void this.leaderboardPanel.update() });
    this.guildPanel = new GuildPanel(
      controller,
      () => {
        this.guildScreen.close();
        this.openSettings('account');
      },
      () => {
        this.guildScreen.close();
        this.leaderboardPanel.showTab('stage');
        this.leaderboardScreen.open();
      },
    );
    this.guildScreen = new ScreenOverlay({ id: 'guilds', title: 'Guild' }, this.guildPanel.el, { onOpen: () => void this.guildPanel.update() });
    this.towerPanel = new TowerPanel(controller, {
      openRace: () => {
        this.towerScreen.close();
        this.leaderboardPanel.showTab('race');
        this.leaderboardScreen.open();
      },
      onClimb: () => this.towerScreen.close(),
    });
    this.towerScreen = new ScreenOverlay({ id: 'tower', title: 'Tower' }, this.towerPanel.el, {
      onOpen: () => {
        this.towerPanel.update();
        this.towerScreen.setMeta(this.towerPanel.headline());
      },
    });
    startReminders(controller);
    this.root = h('div', { class: 'ui', id: 'ui' });
    this.shell.append(this.root);
    this.build();
    this.bind();
    // The portrait needs only the gear being worn; every other gear painting follows a few seconds later, so the
    // first screen is not waiting on the whole armoury.
    void Promise.all([ensureGuardianHdImage(), ensureGearHdImages(equippedGearIds(controller.main.state))]).then(() => {
      this.portraitKey = '';
      this.refreshGuardian(true);
    });
    window.setTimeout(() => void ensureGearHdImages(), 8000);
    const ro = new ResizeObserver(() => this.notifyLayout());
    ro.observe(this.top);
    ro.observe(this.bottom);
    ro.observe(this.shell);
    requestAnimationFrame((t) => this.frame(t));
    if (controller.offlineReport) this.openWelcome(controller.offlineReport);
    else this.maybeOpenDaily();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.dailyShown = false;
        this.visitAt = Date.now();
        this.maybeOpenDaily();
      }
    });
  }

  /** Where each Today row's button goes. */
  private goFromToday(target: TodayTarget): void {
    this.todayScreen.close();
    switch (target) {
      case 'daily':
        this.dailyShown = true;
        this.dailyDialog.open();
        break;
      case 'quests':
        this.journalScreen.open();
        this.journalPanel.showTab('quests');
        break;
      case 'arena':
        this.arenaOverlay.open();
        break;
      case 'rift':
        this.riftUI.button.click();
        break;
      case 'reminders':
        void this.toggleReminders(true);
        break;
      case 'worldboss':
        this.openWorldBoss();
        break;
      default:
        this.screens[target]?.open();
    }
  }

  /** Online rows for Today (Guild Raid attempts, World Boss), fetched when the page opens. */
  private async loadTodayExtras(): Promise<void> {
    const community = this.controller.community;
    const extras: TodayExtras = { raidLeft: null, worldBoss: null };
    if (community?.signedIn) {
      const [raid, world] = await Promise.all([community.myRaid().catch(() => null), community.myWorldBoss().catch(() => null)]);
      extras.raidLeft = raid ? raid.attemptsLeft : null;
      if (world) this.worldBossPanel.view = world;
    }
    extras.worldBoss = this.worldBossTodayRow();
    this.todayPanel.extras = extras;
    if (this.todayScreen.isOpen) this.todayPanel.update();
  }

  private openWorldBoss(): void {
    this.worldBossScreen.open();
  }

  /** The World Boss row on Today: only on World Boss weekends, in builds with online accounts. */
  private worldBossTodayRow(): TodayExtras['worldBoss'] {
    if (!cloudEnv() || !this.controller.main.weekendActive) return null;
    const name = worldBossFor(worldBossWeekend(Date.now())).name;
    const view = this.worldBossPanel.view;
    const signedIn = !!this.controller.community?.signedIn;
    if (!signedIn) return { title: `World Boss: ${name}`, detail: 'Sign in to fight with every other Guardian', ready: false, button: 'Sign in' };
    const left = view?.active ? view.attemptsLeft : BALANCE.worldBoss.attemptsPerDay;
    return {
      title: `World Boss: ${name}`,
      detail: left > 0 ? `${left} attack${left === 1 ? '' : 's'} left today` : 'No attacks left today · back tomorrow',
      ready: left > 0,
      done: left <= 0,
    };
  }

  /** The small "Next goal" banner under the realm name, and a toast with a button when a goal is reached. */
  private refreshGoal(): void {
    const r = this.refs;
    const c = this.controller;
    const g = goalFor(c);
    const hide = !!c.main.state.tower || c.mode === 'rift' || !g;
    // The boss tag stands where the goal does, so the goal steps aside during a boss.
    r.goal.hidden = hide || c.sim.state.boss.active;
    r.weekend.hidden = !c.main.weekendActive || c.mode === 'rift';
    if (g) {
      setText(r.goalText, `Next: ${g.goal.label} · ${goalText(g)}`);
      r.goalFill.style.width = `${Math.max(0, Math.min(100, Math.floor((Math.min(g.value, g.goal.target) / g.goal.target) * 100)))}%`;
    }
    const id = g?.goal.id ?? 'all';
    if (this.shownGoal !== null && this.shownGoal !== id) {
      const reached = goalList().find((d) => d.id === this.shownGoal);
      if (reached) this.announceGoal(reached);
    }
    this.shownGoal = id;
  }

  private announceGoal(goal: GoalDef): void {
    const go = goal.go;
    if (!go) {
      this.toast(`Goal reached: ${goal.label}!`, 'good', 5000);
      return;
    }
    this.toast(`Goal reached: ${goal.label}!`, 'good', 7000, {
      label: 'Take a look',
      testid: 'goal-go',
      run: () => (go === 'rift' ? this.riftUI.button.click() : go === 'arena' ? this.arenaOverlay.open() : this.screens[go]?.open()),
    });
  }

  private reportButton(): El {
    const btn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'open-report' }, ['Report a bug or send feedback']);
    btn.addEventListener('click', () => {
      this.controller.audio.play('ui');
      this.reportDialog?.open();
    });
    return btn;
  }

  /**
   * Shows the daily reward when one is waiting, once per visit, for players who have already
   * started (a brand-new player gets the tutorial first) and when nothing else is on screen.
   */
  private maybeOpenDaily(): void {
    // The browser tests drive the game with seeded saves; a dialog popping up would cover the battlefield.
    if (this.dailyShown || !this.dailyDialog.available || import.meta.env.MODE === 'e2e') return;
    const s = this.controller.sim.state;
    if (s.stats.taps < 10 && s.highestStage <= 1) return;
    const r = this.refs;
    const busy = !r.welcomeModal.hidden || !r.modal.hidden || !r.resetModal.hidden || !r.rebirthModal.hidden || !r.chestModal.hidden || this.dailyDialog.isOpen;
    if (busy) return;
    this.dailyShown = true;
    this.dailyDialog.open();
  }

  private openVault(): void {
    this.setHub(false);
    this.shopScreen.close();
    this.vaultOverlay.open();
  }

  // ---------------------------------------------------------------- UiBridge

  getLayout(): UiLayout {
    const shellRect = this.shell.getBoundingClientRect();
    const topRect = this.top.getBoundingClientRect();
    const bottomRect = this.bottom.getBoundingClientRect();
    const abilityTop = this.refs.abilityBar ? this.refs.abilityBar.getBoundingClientRect().top : bottomRect.top;
    const goldRect = this.refs.goldIcon.getBoundingClientRect();
    return {
      shellWidth: shellRect.width,
      shellHeight: shellRect.height,
      battleTop: topRect.bottom - shellRect.top,
      battleBottom: Math.min(bottomRect.top, abilityTop) - shellRect.top,
      goldTarget: {
        x: goldRect.left + goldRect.width / 2 - shellRect.left,
        y: goldRect.top + goldRect.height / 2 - shellRect.top,
      },
    };
  }

  onLayoutChange(cb: () => void): void {
    this.layoutListeners.push(cb);
  }

  banner(title: string, subtitle: string, kind: BannerKind): void {
    // A celebration already fills the middle of the screen; a routine line under it would only clutter it.
    if (this.celebration.active && (kind === 'stage' || kind === 'level')) return;
    const b = this.refs.banner;
    b.className = `banner banner--${kind}`;
    setText(this.refs.bannerTitle, title);
    setText(this.refs.bannerSub, subtitle);
    void b.offsetWidth;
    b.classList.add('banner--show');
    if (this.bannerTimer !== null) window.clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => b.classList.remove('banner--show'), kind === 'realm' || kind === 'boss' ? 2200 : 1500);
  }

  pulseGold(): void {
    const el = this.refs.goldPill;
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');
  }

  /** Pops a currency pill when its amount rises, so gains are noticed. */
  private bumpOnGain(value: El, amount: number): void {
    const before = Number(value.dataset.amount ?? NaN);
    value.dataset.amount = String(amount);
    if (!(amount > before)) return;
    const pill = value.closest<HTMLElement>('.pill');
    if (!pill) return;
    pill.classList.remove('pill--bump');
    void pill.offsetWidth;
    pill.classList.add('pill--bump');
  }

  /** A short message over the battlefield. `ms` keeps it up longer, for news the player must not miss. */
  /** The phone's vibration on taps and big moments: only in the iPhone app, kept per device outside the save. */
  private vibrationSetting(): El[] {
    if (!nativeApp()) return [];
    const input = h('input', { type: 'checkbox', 'data-testid': 'setting-haptics' }) as HTMLInputElement;
    input.checked = hapticsEnabled();
    input.addEventListener('change', () => {
      setHapticsEnabled(input.checked);
      if (input.checked) haptic('medium');
    });
    return [
      h('label', { class: 'setting setting--toggle' }, [
        h('span', { class: 'setting-text' }, [h('span', { class: 'setting-label' }, ['Vibration']), h('span', { class: 'setting-hint' }, ['A light buzz on taps, bosses and rewards'])]),
        input,
        h('span', { class: 'switch', 'aria-hidden': 'true' }),
      ]),
    ];
  }

  /** iPhone reminders (offline gold full, daily reward ready, World Boss): only in an app build that has them. */
  private remindersSetting(): El[] {
    if (!nativeApp()?.notify) return [];
    const input = h('input', { type: 'checkbox', 'data-testid': 'setting-reminders' }) as HTMLInputElement;
    input.checked = this.controller.main.state.settings.reminders;
    input.addEventListener('change', () => void this.toggleReminders(input.checked).then((on) => (input.checked = on)));
    return [
      h('label', { class: 'setting setting--toggle' }, [
        h('span', { class: 'setting-text' }, [
          h('span', { class: 'setting-label' }, ['Reminders']),
          h('span', { class: 'setting-hint' }, ['A notification when your offline gold is full, a reward is ready or the World Boss arrives. Never at night']),
        ]),
        input,
        h('span', { class: 'switch', 'aria-hidden': 'true' }),
      ]),
    ];
  }

  private async toggleReminders(on: boolean): Promise<boolean> {
    const result = await setReminders(this.controller, on);
    if (on && !result) this.toast('Notifications are off for Tap Guardians. Turn them on in the iPhone Settings app, then try again.', 'warn', 6000);
    else if (on) this.toast('Reminders on. You can turn them off in Settings → Gameplay.', 'good');
    if (this.todayScreen.isOpen) this.todayPanel.update();
    return result;
  }

  /**
   * Routine news is announced the first few times (that is how a player learns the feature) and then left to the menu
   * dots and badges: new Bestiary pages for the first three, Bestiary ranks and Journal claims once each, then
   * Journal claims gathered into one toast every 45 seconds at most.
   */
  private addNews(kind: 'pages' | 'ranks' | 'achievements' | 'quests', name: string): void {
    if (kind === 'pages' && this.taught('page', 3)) return;
    if (kind === 'ranks' && this.taught('rank')) return;
    this.news[kind].push(name);
    const journal = kind === 'achievements' || kind === 'quests';
    const wait = journal && this.taught('journal') ? 45_000 : 5000;
    if (this.newsTimer === 0) this.newsTimer = window.setTimeout(() => this.flushNews(), wait);
  }

  /** True once this kind of news has been shown `times` times on this device; counts this showing. */
  private taught(kind: string, times = 1): boolean {
    const KEY = 'tap-guardians.toasts-taught';
    let seen: Record<string, number> = {};
    try {
      seen = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, number>;
    } catch {
      /* treat as new */
    }
    const n = seen[kind] ?? 0;
    if (n >= times) return true;
    seen[kind] = n + 1;
    try {
      localStorage.setItem(KEY, JSON.stringify(seen));
    } catch {
      /* shown again next visit */
    }
    return false;
  }

  private flushNews(): void {
    this.newsTimer = 0;
    const { pages, ranks, achievements, quests } = this.news;
    const list = (names: string[]) => names.slice(0, 3).join(', ') + (names.length > 3 ? '…' : '');
    const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
    // The Bestiary: one page, one rank, or a summary of both.
    if (pages.length + ranks.length === 1) {
      this.toast(pages.length ? `New Bestiary page: ${pages[0]}` : `${ranks[0]} in the Bestiary`, 'good');
    } else if (pages.length + ranks.length > 1) {
      const parts: string[] = [];
      if (pages.length) parts.push(`${plural(pages.length, 'new Bestiary page')}: ${list(pages)}`);
      if (ranks.length) parts.push(pages.length ? plural(ranks.length, 'new rank') : `${plural(ranks.length, 'new Bestiary rank')}: ${list(ranks)}`);
      this.toast(parts.join(' · '), 'good');
    }
    // The Journal: what is waiting to be claimed.
    if (achievements.length + quests.length === 1) {
      this.toast(
        achievements.length ? `Achievement unlocked: ${achievements[0]}. Claim it in the Journal.` : `Quest complete: ${quests[0]}. Claim it in the Journal.`,
        'good',
      );
    } else if (achievements.length + quests.length > 1) {
      const parts: string[] = [];
      if (achievements.length) parts.push(plural(achievements.length, 'achievement'));
      if (quests.length) parts.push(plural(quests.length, 'quest'));
      this.toast(`${parts.join(' and ')} to claim in the Journal: ${list([...achievements, ...quests])}`, 'good');
    }
    for (const k of Object.keys(this.news) as (keyof typeof this.news)[]) this.news[k] = [];
  }

  toast(message: string, tone: 'info' | 'warn' | 'good' = 'info', ms = TOAST_VISIBLE_MS, action?: { label: string; testid?: string; run: () => void }): void {
    const list = this.refs.toasts;
    for (const old of Array.from(list.children)) {
      if (old.firstChild?.textContent === message || old.textContent === message) old.remove();
    }
    while (list.children.length >= MAX_TOASTS) list.firstElementChild?.remove();
    const button = action
      ? h('button', { type: 'button', class: 'toast-action', ...(action.testid ? { 'data-testid': action.testid } : {}) }, [action.label])
      : null;
    const t = h('div', { class: `toast toast--${tone}${button ? ' toast--action' : ''}`, role: 'status' }, button ? [h('span', {}, [message]), button] : [message]);
    button?.addEventListener('click', (e) => {
      e.stopPropagation();
      t.remove();
      action!.run();
    });
    list.append(t);
    window.setTimeout(() => t.classList.add('toast--out'), ms);
    window.setTimeout(() => t.remove(), ms + 400);
  }

  private notifyLayout(): void {
    const shellRect = this.shell.getBoundingClientRect();
    this.root.style.setProperty('--battle-top', `${Math.round(this.top.getBoundingClientRect().bottom - shellRect.top)}px`);
    for (const cb of this.layoutListeners) cb();
  }

  // ---------------------------------------------------------------- Build

  private build(): void {
    const r = this.refs;

    // Top HUD
    r.stageLabel = h('span', { class: 'stage-label' }, ['STAGE']);
    r.stage = h('span', { class: 'stage-num', 'data-testid': 'stage' });
    r.highest = h('span', { class: 'stage-best', 'data-testid': 'highest-stage' });
    r.realm = h('div', { class: 'realm-name', 'data-testid': 'realm' });
    r.goalFill = h('span', { class: 'goal-fill' });
    r.goalText = h('span', { class: 'goal-text' });
    r.goal = h('button', { class: 'goal-pill', type: 'button', hidden: '', 'data-testid': 'next-goal', 'aria-label': 'Next goal' }, [r.goalFill, r.goalText]);
    r.weekend = h('span', { class: 'weekend-chip', hidden: '', 'data-testid': 'weekend-chip', title: 'Weekend boost' }, [`×${BALANCE.weekend.goldMultiplier} gold weekend`]);
    r.gold = h('span', { class: 'pill-value', 'data-testid': 'gold' });
    r.goldIcon = icon('gold', 'icon icon--currency');
    r.goldPill = h('div', { class: 'pill pill--gold', title: 'Gold' }, [r.goldIcon, r.gold]);
    r.crystals = h('span', { class: 'pill-value', 'data-testid': 'crystals' });
    const crystalPill = h('div', { class: 'pill pill--crystal', title: 'Realm Crystals: scarce — tiny rewards from quests, achievements, Tower milestones and finales, rare specials, near-perfect arcade runs and Realm Guardians. Spend them in the Shop Exchange and Relic Vault. They persist through Rebirth.' }, [
      icon('crystal', 'icon icon--currency'),
      r.crystals,
    ]);
    // Keys live on the Equipment tab badge so gold and crystals stay readable on the top bar.
    r.keys = h('span', { class: 'nav-key-count', 'data-testid': 'keys' });
    r.settingsBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Settings', 'data-testid': 'open-settings' }, [
      icon('settings'),
    ]);
    r.hubBtn = h(
      'button',
      { class: 'icon-btn hub-toggle', type: 'button', 'aria-label': 'Journal, Arcade, Shop and Guilds', 'aria-haspopup': 'true', 'aria-expanded': 'false', 'data-testid': 'open-hub' },
      [icon('menu')],
    );
    this.buildHub();

    r.monsterName = h('span', { class: 'monster-name', 'data-testid': 'monster-name' });
    r.bossLabel = h('span', {}, ['BOSS']);
    r.bossTag = h('span', { class: 'boss-tag' }, [icon('skull', 'icon icon--xs'), r.bossLabel]);
    r.hpFill = h('div', { class: 'hp-fill' });
    r.hpTrail = h('div', { class: 'hp-trail' });
    r.hpText = h('span', { class: 'hp-text', 'data-testid': 'monster-hp' });
    r.hpBar = h('div', { class: 'hp-bar', role: 'progressbar', 'aria-label': 'Monster health', 'aria-valuemin': '0', 'aria-valuemax': '100' }, [
      r.hpTrail,
      r.hpFill,
      r.hpText,
    ]);

    r.fightStatus = h('div', { class: 'fight-status hidden', 'data-testid': 'boss-fight-status' });
    r.pips = h('div', { class: 'pips', 'data-testid': 'monster-pips' });
    for (let i = 0; i < BALANCE.stage.monstersPerStage; i++) r.pips.append(h('i'));
    r.progressLabel = h('span', { class: 'progress-label', 'data-testid': 'progress-label' });
    r.timerFill = h('div', { class: 'timer-fill' });
    r.timerText = h('span', { class: 'timer-text', 'data-testid': 'boss-timer' });
    r.trialPill = h('div', { class: 'trial-pill hidden', 'data-testid': 'tower-pill' });
    r.timer = h('div', { class: 'boss-timer' }, [icon('skull', 'icon icon--xs'), h('div', { class: 'timer-track' }, [r.timerFill]), r.timerText]);
    r.bossBtn = h('button', { class: 'boss-btn', type: 'button', 'data-testid': 'boss-button' });

    this.top = h('header', { class: 'hud-top' }, [
      h('div', { class: 'hud-row' }, [
        h('div', { class: 'stage-badge' }, [r.stageLabel, r.stage, r.highest]),
        h('div', { class: 'currencies' }, [r.goldPill, crystalPill]),
        r.hubBtn,
        r.settingsBtn,
      ]),
      r.realm,
      h('div', { class: 'goal-row' }, [r.goal, r.weekend]),
      r.trialPill,
      h('div', { class: 'monster-row' }, [r.bossTag, r.monsterName]),
      r.hpBar,
      r.fightStatus,
      h('div', { class: 'progress-row' }, [h('div', { class: 'progress-main' }, [r.pips, r.timer, r.progressLabel]), r.bossBtn]),
    ]);

    // Battle overlays
    r.bannerTitle = h('div', { class: 'banner-title' });
    r.bannerSub = h('div', { class: 'banner-sub' });
    r.banner = h('div', { class: 'banner', 'aria-live': 'polite' }, [r.bannerTitle, r.bannerSub]);
    r.toasts = h('div', { class: 'toasts' });
    // Only for someone who has never fought: a returning player knows.
    r.tapHint = h('div', { class: `tap-hint${this.controller.main.state.stats.kills > 0 ? ' tap-hint--gone' : ''}` }, ['Tap the monster to attack']);
    // Boss tell: a big shield button with a countdown ring while the boss winds up (see GameSimulation.bossTell).
    r.parryRing = h('span', { class: 'parry-ring' });
    r.parryBtn = h('button', { class: 'parry-btn hidden', type: 'button', 'data-testid': 'parry-button', 'aria-label': 'Parry the boss attack' }, [
      r.parryRing,
      icon('shield', 'icon parry-icon'),
      h('span', { class: 'parry-label' }, ['PARRY']),
    ]);
    // Combo: fills as you tap, then burns down as Fury (see BattleFlow).
    r.comboLabel = h('b', { 'data-testid': 'combo-label' });
    r.comboFill = h('span', { class: 'combo-fill' });
    r.combo = h('div', { class: 'combo hidden', 'data-testid': 'combo' }, [r.comboLabel, h('span', { class: 'combo-bar' }, [r.comboFill])]);
    r.trickName = h('b');
    r.trickText = h('span');
    r.trickCount = h('span', { class: 'trick-count', 'data-testid': 'trick-count' });
    r.trick = h('div', { class: 'trick-tag hidden', 'data-testid': 'trick-tag', 'aria-live': 'polite' }, [h('span', { class: 'trick-head' }, [r.trickName, r.trickCount]), r.trickText]);
    this.top.append(h('div', { class: 'trick-slot' }, [r.trick]));
    r.staggerTag = h('div', { class: 'stagger-tag hidden', 'data-testid': 'stagger-tag', 'aria-live': 'polite' }, ['Staggered! Hits land harder']);

    // Lower HUD
    r.statTap = h('b', { 'data-testid': 'tap-damage' });
    r.statCrit = h('b');
    r.statDps = h('b', { 'data-testid': 'companion-dps' });
    const stats = h('div', { class: 'combat-strip' }, [
      h('div', { class: 'stat' }, [icon('sword', 'icon icon--sm'), h('span', {}, ['Tap']), r.statTap]),
      h('div', { class: 'stat' }, [icon('crit', 'icon icon--sm'), h('span', {}, ['Crit']), r.statCrit]),
      h('div', { class: 'stat' }, [icon('companions', 'icon icon--sm'), h('span', {}, ['Allies/s']), r.statDps]),
    ]);
    const abilityBar = this.buildAbilityBar();

    r.panelTitle = h('h2', { class: 'panel-title' });
    r.panelToggle = h('button', { class: 'icon-btn icon-btn--sm panel-toggle', type: 'button', 'aria-label': 'Expand panel', 'aria-expanded': 'false' }, [
      icon('chevronUp'),
    ]);
    r.panelBody = h('div', { class: 'panel-body', 'data-scroll': '' });
    r.panel = h('section', { class: 'panel', 'aria-labelledby': 'panel-title' }, [
      h('div', { class: 'panel-head' }, [r.panelTitle, r.panelToggle]),
      r.panelBody,
    ]);
    r.panelTitle.id = 'panel-title';

    r.nav = h('nav', { class: 'bottom-nav', 'aria-label': 'Game sections' });
    for (const tab of TABS) {
      const kids: (El | string)[] = [icon(tab.icon, 'icon nav-icon'), h('span', { class: 'nav-label' }, [tab.label])];
      if (tab.id === 'equipment') {
        kids.push(h('span', { class: 'nav-key-badge', title: 'Chest keys held. Open chests in the Gear tab.' }, [icon('key', 'icon icon--xs'), r.keys]));
      }
      r.nav.append(h('button', { class: 'nav-btn', type: 'button', 'data-tab': tab.id, 'aria-label': tab.label }, kids));
    }

    this.bottom = h('footer', { class: 'hud-bottom' }, [stats, abilityBar, r.panel, r.nav]);

    this.buildGuardianPanel();
    this.buildSettings();

    this.buildRebirthDialog();
    this.buildResetDialog();
    this.buildWelcomeDialog();
    this.buildChestDialog();
    this.tutorial = new Tutorial(this.tutorialHost(), (name, props) => this.controller.analytics?.track(name, props));
    this.offerStarter();
    this.riftUI = new RiftUI(this.controller, { toast: (m, t) => this.toast(m, t), banner: (a, b, k) => this.banner(a, b, k) });
    r.furyGlow = h('div', { class: 'fury-glow', 'aria-hidden': 'true' });
    this.root.append(r.furyGlow, this.top, r.banner, r.toasts, r.tapHint, r.parryBtn, r.staggerTag, r.combo, this.tutorial.el, this.bottom, r.hubScrim, r.hub, r.modal, r.rebirthModal, r.resetModal, r.welcomeModal, r.chestModal, this.dailyDialog.modal, ...(this.reportDialog ? [this.reportDialog.modal] : []), ...(this.cloudPanel ? [this.cloudPanel.modal] : []), this.equipmentScreen.el, this.guardiansScreen.el, this.starterPicker.modal, this.leaderboardScreen.el, this.guildScreen.el, this.towerScreen.el, this.pathsScreen.el, this.journalScreen.el, this.bestiaryScreen.el, this.corruptionScreen.el, this.arcadeScreen.el, this.shopScreen.el, this.todayScreen.el, this.worldBossScreen.el, this.seasonScreen.el, this.arcadeOverlay.el, this.arenaOverlay.el, this.vaultOverlay.el, this.celebration.el, ...this.riftUI.elements.filter((el) => el !== this.riftUI.strip && el !== this.riftUI.button));
    this.top.append(this.riftUI.strip);
    this.refs.hubBtn.before(this.riftUI.button);
    this.renderTab();
    this.refreshSkillsNav();
  }

  private buildAbilityBar(): El {
    const r = this.refs;
    r.manaText = h('span', { class: 'mana-text', 'data-testid': 'mana' });
    r.manaFill = h('div', { class: 'mana-fill' });
    const buttons = ABILITIES.map((def) => {
      const sub = h('span', { class: 'ability-sub' });
      const fill = h('i', { class: 'ability-cd', 'aria-hidden': 'true' });
      const lv = h('span', { class: 'ability-lv', 'aria-hidden': 'true' });
      const btn = h('button', { class: 'ability-btn', type: 'button', 'data-ability': def.id, 'data-testid': `ability-${def.id}`, title: def.description, hidden: '' }, [
        fill,
        icon(def.icon, 'icon ability-icon'),
        h('span', { class: 'ability-name' }, [def.name]),
        lv,
        sub,
      ]);
      this.abilityRefs[def.id] = { btn, sub, fill, lv };
      return btn;
    });
    r.abilityRow = h('div', { class: 'ability-row' }, buttons);
    r.abilityHint = h('p', { class: 'ability-hint', 'data-testid': 'ability-hint' }, ['Learn abilities in the Guardian tab']);
    r.hudFold = h('button', { class: 'hud-fold', type: 'button', 'data-testid': 'hud-fold', 'aria-label': 'Hide menu', 'aria-expanded': 'true' }, [icon('chevronDown', 'icon')]);
    const bar = h('div', { class: 'ability-bar', role: 'group', 'aria-label': 'Abilities', 'data-testid': 'ability-bar' }, [
      r.hudFold,
      h('div', { class: 'mana' }, [r.manaText, h('div', { class: 'mana-track' }, [r.manaFill])]),
      r.abilityRow,
      r.abilityHint,
    ]);
    r.abilityBar = bar;
    bar.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-ability]');
      if (!btn) return;
      if (!this.controller.useAbility(btn.dataset.ability!)) {
        btn.classList.add('shake');
        window.setTimeout(() => btn.classList.remove('shake'), 300);
      }
    });
    return bar;
  }

  private refreshAbilities(): void {
    const r = this.refs;
    const c = this.controller;
    const s = c.sim.state;
    const max = c.sim.maxMana;
    const current = Math.max(0, Math.min(max, s.mana));
    const pct = max > 0 ? current / max : 0;
    setText(r.manaText, `Mana ${Math.floor(current)} / ${Math.floor(max)}`);
    r.manaFill.style.width = `${pct * 100}%`;
    let learned = 0;
    for (const def of ABILITIES) {
      const refs = this.abilityRefs[def.id];
      if (!refs) continue;
      const runtime = s.abilities[def.id];
      const level = runtime?.level ?? 0;
      refs.btn.hidden = level < 1;
      if (level < 1) continue;
      learned++;
      const stats = abilityStatsAt(def, level, c.sim.cfg);
      const cooldown = runtime?.cooldown ?? 0;
      const active = runtime?.active ?? 0;
      const ready = cooldown <= 0 && active <= 0 && s.mana >= stats.manaCost;
      setClass(refs.btn, 'ability-btn--active', active > 0);
      setClass(refs.btn, 'ability-btn--ready', ready);
      let label: string;
      if (active > 0) label = `${Math.ceil(active)}s`;
      else if (cooldown > 0) label = `${Math.ceil(cooldown)}s`;
      else label = `${stats.manaCost} mana`;
      setText(refs.sub, label);
      setText(refs.lv, String(level));
      refs.fill.style.setProperty('--cd', String(cooldown > 0 ? cooldown / stats.cooldownSeconds : 0));
    }
    r.abilityHint.hidden = learned > 0;
    r.abilityRow.hidden = learned === 0;
    setClass(r.abilityRow, 'ability-row--dense', learned > 5);
  }

  private buildGuardianPanel(): void {
    const r = this.refs;
    const portrait = h('canvas', { class: 'portrait', width: '160', height: '160', 'aria-hidden': 'true' }) as HTMLCanvasElement;
    r.portrait = portrait;
    r.changeHero = h(
      'button',
      { class: 'portrait-frame portrait-btn', type: 'button', 'aria-label': 'Open equipment', title: 'Guardian and gear', 'data-testid': 'change-hero' },
      [portrait],
    );
    r.changeHero.addEventListener('click', () => {
      this.controller.audio.play('ui');
      this.equipmentScreen.open();
    });
    r.gName = h('span', { class: 'g-hero-name', 'data-testid': 'hero-label' });
    r.gLevel = h('span', { class: 'g-level', 'data-testid': 'guardian-level' });
    r.gDamage = h('span', { class: 'g-detail' });
    r.gMilestone = h('span', { class: 'g-detail g-detail--dim' });
    r.buyModes = h('div', { class: 'segmented', role: 'radiogroup', 'aria-label': 'Purchase amount' });
    for (const mode of BUY_MODES) {
      r.buyModes.append(
        h('button', { type: 'button', role: 'radio', 'data-mode': String(mode), 'data-testid': `buy-mode-${mode}` }, [
          mode === 'max' ? 'MAX' : `x${mode}`,
        ]),
      );
    }
    r.buyLevels = h('span', { class: 'buy-levels' });
    r.buyCost = h('span', { class: 'buy-cost', 'data-testid': 'upgrade-cost' });
    r.buyBtn = h('button', { class: 'buy-btn', type: 'button', 'data-testid': 'buy-guardian' }, [
      r.buyLevels,
      h('span', { class: 'buy-cost-row' }, [icon('gold', 'icon icon--xs'), r.buyCost]),
    ]);

    r.gStats = h('dl', { class: 'g-stats' });
    r.guardianPanel = h('div', { class: 'guardian-panel', 'data-testid': 'guardian-panel' }, [
      h('div', { class: 'g-row' }, [
        r.changeHero,
        h('div', { class: 'g-info' }, [h('div', { class: 'g-name' }, [r.gName, ' ', r.gLevel]), r.gDamage, r.gMilestone]),
        h('div', { class: 'g-buy' }, [r.buyModes, r.buyBtn]),
      ]),
      r.gStats,
      this.abilitiesPanel.el,
    ]);
  }

  private readonly settingsTabButtons = new Map<SettingsTab, HTMLButtonElement>();
  private readonly settingsPaneEls = new Map<SettingsTab, El>();

  /** Account, Sound, Gameplay and More: one pane at a time instead of one long page. */
  private settingsTabs(): El {
    const bar = h('div', { class: 'equip-tabs settings-tabs', role: 'tablist', 'aria-label': 'Settings sections' });
    for (const id of SETTINGS_TABS) {
      const btn = h('button', { class: 'equip-tab', type: 'button', role: 'tab', 'data-testid': `settings-tab-${id}` }, [SETTINGS_TAB_LABEL[id]]) as HTMLButtonElement;
      btn.addEventListener('click', () => {
        this.showSettingsTab(id);
        this.controller.audio.play('ui');
      });
      this.settingsTabButtons.set(id, btn);
      bar.append(btn);
    }
    return bar;
  }

  showSettingsTab(tab: SettingsTab): void {
    for (const [id, btn] of this.settingsTabButtons) {
      btn.setAttribute('aria-selected', String(id === tab));
      btn.classList.toggle('equip-tab--active', id === tab);
    }
    for (const [id, pane] of this.settingsPaneEls) pane.hidden = id !== tab;
    const body = this.settingsPaneEls.get(tab)?.parentElement;
    if (body) body.scrollTop = 0;
  }

  private settingsPanes(
    slider: (key: 'musicVolume' | 'sfxVolume', label: string) => El,
    toggle: (key: keyof Settings, label: string, hint: string) => El,
  ): El[] {
    const r = this.refs;
    const pane = (id: SettingsTab, children: (El | null)[]): El => {
      const el = h('section', { class: 'settings-pane', 'data-testid': `settings-pane-${id}` }, children.filter((c): c is El => c !== null));
      this.settingsPaneEls.set(id, el);
      return el;
    };
    return [
      pane('account', [
        ...(this.cloudPanel ? [h('h3', {}, ['Account & cloud save']), this.cloudPanel.section] : []),
        ...(this.giftCodePanel ? [h('h3', {}, ['Gift codes']), this.giftCodePanel.section] : []),
        h('h3', {}, ['Progress']),
        r.statsList,
        r.saveInfo,
        h('div', { class: 'dialog-actions' }, [r.saveNow]),
      ]),
      pane('sound', [
        h('h3', {}, ['Sound']),
        slider('musicVolume', 'Music'),
        h('div', { class: 'setting setting--stack' }, [h('span', { class: 'setting-label' }, ['Music style']), r.musicStyles, r.musicStyleHint]),
        h('div', { class: 'setting setting--stack' }, [h('span', { class: 'setting-label' }, ['Music track']), r.musicTrack, r.musicTrackHint]),
        slider('sfxVolume', 'Sound effects'),
        toggle('coinSound', 'Coin collect sound', 'The chime as coins are collected'),
        h('div', { class: 'setting setting--stack' }, [h('span', { class: 'setting-label' }, ['Tap sound']), r.tapSounds, r.tapSoundHint]),
      ]),
      pane('gameplay', [
        h('h3', {}, ['Gameplay & effects']),
        toggle('autoBoss', 'Auto boss challenge', 'Challenge the boss automatically when ready'),
        toggle('autoTap', 'Auto tap', 'Keep tapping for you while a monster is alive'),
        toggle('screenShake', 'Screen shake', 'Shake on critical hits and boss events'),
        toggle('reducedEffects', 'Reduce effects', 'Fewer particles and calmer motion'),
        toggle('animatedBackgrounds', 'Animated backgrounds', 'Moving scenery. Turn off if the game runs slowly'),
        toggle('damageNumbers', 'Damage numbers', 'Show floating damage values'),
        ...this.vibrationSetting(),
        ...this.remindersSetting(),
        h('div', { class: 'setting' }, [h('span', { class: 'setting-label' }, ['Number format']), r.notation]),
      ]),
      pane('more', [
        h('h3', {}, ['Help']),
        h('div', { class: 'dialog-actions' }, [r.replayTutorial, ...(this.reportDialog ? [this.reportButton()] : [])]),
        h('h3', {}, ['Danger zone']),
        h('section', { class: 'danger-zone' }, [
          h('p', {}, ['Start over from the very beginning. This permanently erases your stage, gold, companions, equipment, Rebirths, the skill tree, crystals, achievements and records. Your sound and display settings are kept.']),
          h('div', { class: 'dialog-actions' }, [r.resetBtn]),
        ]),
        h('p', { class: 'fineprint' }, [
          'Heroes, companions, monsters and realm backdrops are AI-generated paintings made for this game. Music and sound are made live by the game, except the Real recordings: eight tracks shared freely (CC0) by independent composers.',
        ]),
        h('p', { class: 'fineprint legal-links' }, [
          h('a', { href: './privacy.html', target: '_blank', rel: 'noopener', 'data-testid': 'link-privacy' }, ['Privacy Policy']),
          ' · ',
          h('a', { href: './terms.html', target: '_blank', rel: 'noopener', 'data-testid': 'link-terms' }, ['Terms of Service']),
        ]),
        this.buildTag(),
      ]),
    ];
  }

  private buildSettings(): void {
    const r = this.refs;
    const toggle = (key: keyof Settings, label: string, hint: string) => {
      const input = h('input', { type: 'checkbox', 'data-setting': key, 'data-testid': `setting-${key}` });
      return h('label', { class: 'setting setting--toggle' }, [
        h('span', { class: 'setting-text' }, [h('span', { class: 'setting-label' }, [label]), h('span', { class: 'setting-hint' }, [hint])]),
        input,
        h('span', { class: 'switch', 'aria-hidden': 'true' }),
      ]);
    };
    const slider = (key: 'musicVolume' | 'sfxVolume', label: string) =>
      h('label', { class: 'setting setting--slider' }, [
        h('span', { class: 'setting-label' }, [label]),
        h('input', { type: 'range', min: '0', max: '100', step: '5', 'data-setting': key, 'data-testid': `setting-${key}` }),
      ]);

    r.notation = h('div', { class: 'segmented segmented--sm', role: 'radiogroup', 'aria-label': 'Number format' }, [
      h('button', { type: 'button', role: 'radio', 'data-notation': 'letters' }, ['1.5aa']),
      h('button', { type: 'button', role: 'radio', 'data-notation': 'scientific' }, ['1.5e33']),
    ]);
    r.musicStyles = h(
      'div',
      { class: 'tap-sounds music-styles', role: 'radiogroup', 'aria-label': 'Music style', 'aria-describedby': 'music-style-hint' },
      MUSIC_STYLES.map((m) =>
        h('button', { type: 'button', role: 'radio', 'data-music-style': m.id, 'data-testid': `music-style-${m.id}`, title: m.hint }, [m.label]),
      ),
    );
    r.musicStyleHint = h('p', { class: 'setting-hint tap-sound-hint', id: 'music-style-hint', 'aria-live': 'polite' });
    r.musicTrack = h(
      'select',
      { class: 'track-select', 'aria-label': 'Music track', 'aria-describedby': 'music-track-hint', 'data-testid': 'music-track' },
      [
        h('option', { value: 'auto' }, ['Follow the realm (default)']),
        ...SONG_IDS.map((id) => h('option', { value: id }, [SONGS[id].name])),
      ],
    );
    r.musicTrackHint = h('p', { class: 'setting-hint tap-sound-hint', id: 'music-track-hint', 'aria-live': 'polite' });
    r.tapSounds = h(
      'div',
      { class: 'tap-sounds', role: 'radiogroup', 'aria-label': 'Tap sound', 'aria-describedby': 'tap-sound-hint' },
      TAP_SOUNDS.map((t) =>
        h('button', { type: 'button', role: 'radio', 'data-tap-sound': t.id, 'data-testid': `tap-sound-${t.id}`, title: t.hint }, [t.label]),
      ),
    );
    r.tapSoundHint = h('p', { class: 'setting-hint tap-sound-hint', id: 'tap-sound-hint', 'aria-live': 'polite' });
    r.saveInfo = h('p', { class: 'save-info', 'data-testid': 'save-info' });
    r.saveNow = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'save-now' }, ['Save now']);
    r.replayTutorial = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'replay-tutorial' }, ['Replay the tutorial']);
    r.resetBtn = h('button', { class: 'text-btn text-btn--danger', type: 'button', 'data-testid': 'reset-progress' }, ['Reset account']);
    r.statsList = h('dl', { class: 'run-stats' });
    r.closeSettings = h('button', { class: 'icon-btn icon-btn--sm', type: 'button', 'aria-label': 'Close settings', 'data-testid': 'close-settings' }, [
      icon('close'),
    ]);

    const dialog = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'settings-title' }, [
      h('div', { class: 'dialog-head' }, [h('h2', { id: 'settings-title' }, ['Settings']), r.closeSettings]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [this.settingsTabs(), ...this.settingsPanes(slider, toggle)]),
    ]);
    r.modal = h('div', { class: 'modal', hidden: '' }, [dialog]);
    this.showSettingsTab('account');
  }

  private buildRebirthDialog(): void {
    const r = this.refs;
    r.rebirthBody = h('div', { class: 'rebirth-body' });
    r.rebirthConfirm = h('button', { class: 'buy-btn buy-btn--ready', type: 'button', 'data-testid': 'confirm-rebirth' }, ['Rebirth now']);
    r.rebirthCancel = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'cancel-rebirth' }, ['Not yet']);
    const dialog = h('div', { class: 'dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'rebirth-title' }, [
      h('div', { class: 'dialog-head' }, [h('h2', { id: 'rebirth-title' }, ['Rebirth']), h('span')]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [r.rebirthBody]),
      h('div', { class: 'dialog-actions' }, [r.rebirthCancel, r.rebirthConfirm]),
    ]);
    r.rebirthModal = h('div', { class: 'modal', hidden: '', 'data-testid': 'rebirth-modal' }, [dialog]);
    r.rebirthConfirm.addEventListener('click', () => {
      const before = this.controller.sim.state.rebirths;
      const gained = this.controller.rebirthPreview();
      this.closeRebirth();
      if (!this.controller.rebirth()) {
        this.toast(`Defeat the Realm Guardian on stage ${gained.requiredStage} first.`, 'warn');
        return;
      }
      this.banner('Rebirth', `+${gained.skillPoints} skill points · Rebirth ${before + 1}`, 'realm');
      this.toast(before === 0 ? 'The Rebirth skill tree is unlocked. Spend your skill points in the Skills screen.' : 'Your Guardian begins anew, stronger than before.', 'good');
    });
    r.rebirthCancel.addEventListener('click', () => this.closeRebirth());
    r.rebirthModal.addEventListener('click', (e) => {
      if (e.target === r.rebirthModal) this.closeRebirth();
    });
  }

  private buildResetDialog(): void {
    const r = this.refs;
    r.resetConfirm = h('button', { class: 'buy-btn buy-btn--danger', type: 'button', 'data-testid': 'confirm-reset' }, ['Erase everything']);
    r.resetCancel = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'cancel-reset' }, ['Keep my progress']);
    r.resetSummary = h('p', { 'data-testid': 'reset-summary' });
    const dialog = h('div', { class: 'dialog', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'reset-title' }, [
      h('div', { class: 'dialog-head' }, [h('h2', { id: 'reset-title' }, ['Reset your account?']), h('span')]),
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [
        r.resetSummary,
        h('p', {}, ['Everything is erased and a brand new Guardian begins on stage 1. This cannot be undone. If you are signed in, your cloud save is replaced too.']),
      ]),
      h('div', { class: 'dialog-actions' }, [r.resetCancel, r.resetConfirm]),
    ]);
    r.resetModal = h('div', { class: 'modal', hidden: '', 'data-testid': 'reset-modal' }, [dialog]);
    r.resetConfirm.addEventListener('click', () => {
      this.closeReset();
      this.controller.resetProgress();
      this.closeSettings();
      this.toast('Account reset. A new journey begins.', 'info');
    });
    r.resetCancel.addEventListener('click', () => this.closeReset());
    r.resetModal.addEventListener('click', (e) => {
      if (e.target === r.resetModal) this.closeReset();
    });
  }

  private openReset(): void {
    const s = this.controller.sim.state;
    setText(
      this.refs.resetSummary,
      `You are about to lose: best stage ${s.highestStage}, ${s.rebirths} Rebirth${s.rebirths === 1 ? '' : 's'}, ${s.skillPointsEarned} skill points earned and ${Object.keys(s.companions).length} recruited companions, along with all gold, gear and records.`,
    );
    this.refs.resetModal.hidden = false;
    this.refs.resetCancel.focus();
  }

  private closeReset(): void {
    this.refs.resetModal.hidden = true;
  }

  private openRebirth(): void {
    const r = this.refs;
    if (this.controller.sim.state.tower) {
      this.toast('Rebirth is paused while you climb the Tower. Leave it first.', 'info');
      return;
    }
    const preview = this.controller.rebirthPreview();
    if (!preview.allowed) {
      this.toast(`Defeat the Realm Guardian on stage ${preview.requiredStage} to Rebirth.`, 'info');
      return;
    }
    const kept = [
      'Your skill points and every Rebirth skill you have unlocked',
      'Realm Crystals (spend them in the Shop Exchange)',
      'All cosmetics you have earned',
      'Your best stage, titles, achievements and records',
    ];
    const reset = [
      'Your stage, gold, Guardian level and companions',
      'Learned abilities and their levels, plus mana',
      'All equipment, your inventory and fragments',
      'Chest keys',
    ];
    const gains = [
      `+${preview.skillPoints} skill points for the Rebirth skill tree (more the higher your stage)`,
      `All damage x${rebirthDamageMultiplier(this.controller.main.state.rebirths + 1)} from Rebirths in all (now x${rebirthDamageMultiplier(this.controller.main.state.rebirths)}), multiplying every other bonus; from about 11 Rebirths it grows x${BALANCE.rebirth.damageMultiplierPerRebirth} with each one`,
      `+${Math.round(BALANCE.rebirth.goldPerRebirth * 100)}% gold gain (permanent)`,
      `A head start: your next run begins on stage ${preview.startStage}${preview.startGold.gt(0) ? ` with ${this.fmt(preview.startGold)} gold` : ''}`,
    ];
    const list = (title: string, items: string[]) => [h('h3', {}, [title]), h('ul', { class: 'rebirth-list' }, items.map((i) => h('li', {}, [i])))];
    // Skill points grow with every stage past the gate, so show what pushing further would pay.
    const state = this.controller.sim.state;
    const here = state.stage;
    const steps = [0, 50, 100, 200].map((extra) => ({ stage: here + extra, points: skillPointsForRebirth(here + extra, state.rebirths) }));
    const push = h('div', { class: 'rebirth-push', 'data-testid': 'rebirth-push' }, [
      h('p', { class: 'rebirth-push-head' }, ['Push further for more points']),
      h(
        'div',
        { class: 'rebirth-push-steps' },
        steps.map((step, i) =>
          h('div', { class: `rebirth-push-step${i === 0 ? ' rebirth-push-step--now' : ''}` }, [
            h('span', {}, [i === 0 ? 'Now' : `Stage ${step.stage}`]),
            h('b', {}, [`${step.points}`]),
          ]),
        ),
      ),
      h('p', { class: 'rebirth-push-tip' }, ['Tip: keep climbing while you still make progress, and Rebirth once you are stuck. Rebirthing the moment it unlocks is the slowest way to grow.']),
    ]);
    const before = rebirthDamageMultiplier(state.rebirths);
    const after = rebirthDamageMultiplier(state.rebirths + 1);
    const worth = this.rebirthWorthIt();
    const next = steps[1]!;
    const verdict = h('div', { class: `rebirth-verdict${worth ? ' rebirth-verdict--go' : ''}`, 'data-testid': 'rebirth-verdict' }, [
      h('div', { class: 'rebirth-verdict-gains' }, [
        h('span', {}, [h('b', {}, [`+${preview.skillPoints}`]), ' skill points']),
        h('span', {}, [h('b', {}, [`×${after}`]), ` damage (now ×${before})`]),
        h('span', {}, [h('b', {}, [`Stage ${preview.startStage}`]), ' head start']),
      ]),
      h('p', { class: 'rebirth-verdict-text' }, [
        worth
          ? 'Good time to Rebirth: your run has stopped moving, and a fresh run with these gains will climb past here quickly.'
          : `You are still climbing. Reaching stage ${next.stage} would raise this to ${next.points} skill points.`,
      ]),
    ]);
    r.rebirthBody.replaceChildren(
      verdict,
      h('p', {}, [`You are on stage ${this.controller.sim.state.stage}. A Rebirth starts a fresh run with permanent gains.`]),
      push,
      ...list('You gain', gains),
      ...list('You reset', reset),
      ...list('You keep', kept),
    );
    r.rebirthModal.hidden = false;
    r.rebirthCancel.focus();
    this.controller.audio.play('ui');
  }

  private closeRebirth(): void {
    this.refs.rebirthModal.hidden = true;
  }

  private buildWelcomeDialog(): void {
    const r = this.refs;
    r.welcomeBody = h('div', { class: 'welcome-body' });
    r.welcomeDismiss = h('button', { class: 'buy-btn buy-btn--ready welcome-collect', type: 'button', 'data-testid': 'dismiss-welcome' }, ['Collect']);
    const hero = h('div', { class: 'welcome-hero' }, [
      h('span', { class: 'welcome-hero-art', 'aria-hidden': 'true' }),
      h('div', { class: 'welcome-hero-text' }, [h('h2', { id: 'welcome-title' }, ['Welcome back, Guardian']), h('p', { class: 'welcome-away', 'data-testid': 'welcome-away' })]),
    ]);
    const banner = hero.firstElementChild as HTMLElement;
    fillArtSlot(banner, 'offline', 'banner', '');
    onPaintedArtReady(() => fillArtSlot(banner, 'offline', 'banner', ''));
    const dialog = h('div', { class: 'dialog dialog--welcome', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'welcome-title' }, [
      hero,
      h('div', { class: 'dialog-body', 'data-scroll': '' }, [r.welcomeBody]),
      h('div', { class: 'dialog-actions' }, [r.welcomeDismiss]),
    ]);
    r.welcomeModal = h('div', { class: 'modal', hidden: '', 'data-testid': 'welcome-modal' }, [dialog]);
    r.welcomeDismiss.addEventListener('click', () => this.closeWelcome());
  }

  /**
   * The welcome-back screen: how long the player was away (and how much of it the offline cap counted), the
   * companions who kept watch, and what they earned, counted up on open.
   */
  private openWelcome(report: OfflineReport): void {
    const r = this.refs;
    const n = (v: Parameters<typeof formatNumber>[0]) => this.fmt(v);
    const state = this.controller.sim.state;
    const away = r.welcomeModal.querySelector('.welcome-away') as HTMLElement;
    setText(away, `You were away for ${formatDuration(report.elapsedSeconds)}`);

    // The cap bar: how much of the absence counted.
    const share = report.capSeconds > 0 ? Math.min(1, report.elapsedSeconds / report.capSeconds) : 1;
    const capRow = h('div', { class: `welcome-cap${report.capped ? ' welcome-cap--full' : ''}`, 'data-testid': 'welcome-cap' }, [
      h('div', { class: 'welcome-cap-head' }, [
        h('span', {}, ['Offline time counted']),
        h('b', {}, [`${formatDuration(report.creditedSeconds)} / ${formatDuration(report.capSeconds)}`]),
      ]),
      h('span', { class: 'welcome-cap-track' }, [h('span', { class: 'welcome-cap-fill', style: `width:${Math.round(share * 100)}%` })]),
      ...(report.capped ? [h('p', { class: 'welcome-cap-note' }, ['Your offline time is full. Raise the cap in the skill tree to earn for longer.'])] : []),
    ]);

    // The companions who kept watch (the first few recruited).
    const watchers = COMPANIONS.filter((c) => (state.companions[c.id] ?? 0) > 0).slice(0, 6);
    const watch = watchers.length
      ? h('div', { class: 'welcome-watch' }, [
          h('div', { class: 'welcome-watch-faces' }, watchers.map((c, i) => h('img', { class: 'welcome-face', src: companionPortraitUrl(c.id), alt: '', style: `--i:${i}` }))),
          h('span', { class: 'welcome-watch-text' }, [watchers.length === 1 ? `${watchers[0]!.name} kept watch` : `Your ${watchers.length} companions kept watch`]),
        ])
      : null;

    const tiles: HTMLElement[] = [];
    if (report.gold.gt(0)) {
      const amount = h('b', { class: 'welcome-tile-value', 'data-testid': 'welcome-gold' }, [n(report.gold)]);
      tiles.push(h('div', { class: 'welcome-tile welcome-tile--gold' }, [icon('gold', 'icon welcome-tile-icon'), h('span', { class: 'welcome-tile-label' }, ['Gold earned']), amount]));
      this.countUp(amount, report.gold);
    }
    if (report.kills > 0) {
      tiles.push(
        h('div', { class: 'welcome-tile' }, [icon('skull', 'icon welcome-tile-icon'), h('span', { class: 'welcome-tile-label' }, ['Monsters defeated']), h('b', { class: 'welcome-tile-value' }, [n(report.kills)])]),
      );
    }
    if (report.arcadeEnergy > 0) {
      tiles.push(
        h('div', { class: 'welcome-tile' }, [icon('arcade', 'icon welcome-tile-icon'), h('span', { class: 'welcome-tile-label' }, ['Arcade energy']), h('b', { class: 'welcome-tile-value' }, [`+${report.arcadeEnergy}`])]),
      );
    }

    let note: string;
    if (report.gold.gt(0) && !report.hasCompanions) note = 'Your Guardian kept fighting while you were away. Recruit companions to earn much more.';
    else if (report.gold.gt(0)) note = 'Bosses wait for you: they are never fought offline.';
    else if (report.hasCompanions) note = 'Your companions kept watch but could not defeat a monster. Level them up to earn gold while you are away.';
    else note = 'Recruit companions to earn more gold while you are away.';

    r.welcomeBody.replaceChildren(
      ...(watch ? [watch] : []),
      ...(tiles.length ? [h('div', { class: `welcome-tiles welcome-tiles--${tiles.length}` }, tiles)] : []),
      capRow,
      h('p', { class: 'welcome-note' }, [note]),
    );
    setText(r.welcomeDismiss, report.gold.gt(0) ? 'Collect' : 'Continue');
    r.welcomeModal.hidden = false;
    r.welcomeDismiss.focus();
  }

  /** Counts a gold figure up from zero over about a second (skipped with reduced effects). */
  private countUp(el: HTMLElement, target: Decimal): void {
    if (this.root.classList.contains('reduced-effects') || target.lt(10)) return;
    const start = performance.now();
    const duration = 900;
    const step = (now: number): void => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = this.fmt(t >= 1 ? target : target.mul(eased).floor());
      if (t < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  private buildChestDialog(): void {
    const r = this.refs;
    r.chestTitle = h('h2', { id: 'chest-title', class: 'chest-reveal-title' }, ['Chest opened']);
    r.chestStage = h('button', { type: 'button', class: 'chest-reveal-stage', 'aria-label': 'Skip the opening' });
    r.chestBest = h('p', { class: 'chest-reveal-best' });
    r.chestBody = h('div', { class: 'chest-reveal', 'data-testid': 'chest-results' });
    r.chestClose = h('button', { class: 'chest-collect', type: 'button', 'data-testid': 'chest-close' }, ['Collect']);
    r.chestEquip = h('button', { class: 'chest-collect chest-collect--equip', type: 'button', 'data-testid': 'chest-equip-best', hidden: '' });
    r.chestAgain = h('button', { class: 'chest-collect chest-collect--again', type: 'button', 'data-testid': 'chest-open-again', hidden: '' });
    r.chestDialog = h('div', { class: 'chest-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'chest-title' }, [
      r.chestStage,
      r.chestTitle,
      r.chestBest,
      h('div', { class: 'chest-reveal-scroll', 'data-scroll': '' }, [r.chestBody]),
      h('div', { class: 'chest-reveal-actions' }, [r.chestEquip, r.chestAgain, r.chestClose]),
    ]);
    r.chestModal = h('div', { class: 'modal modal--chest', hidden: '', 'data-testid': 'chest-modal' }, [r.chestDialog]);
    r.chestClose.addEventListener('click', () => {
      r.chestModal.hidden = true;
      this.controller.audio.play('ui');
    });
    r.chestEquip.addEventListener('click', () => {
      const done = this.controller.equipBestUpgrades();
      r.chestModal.hidden = true;
      this.toast(done.length ? `Equipped ${done.length} upgrade${done.length === 1 ? '' : 's'}.` : 'You are already wearing your best gear.', done.length ? 'good' : 'info');
    });
    r.chestAgain.addEventListener('click', () => {
      const tier = Number(r.chestAgain.dataset.tier);
      const count = Number(r.chestAgain.dataset.count);
      if (this.controller.openChest(tier, count).length === 0) r.chestModal.hidden = true;
    });
    // Tapping the chest skips straight to the loot.
    r.chestStage.addEventListener('click', () => r.chestDialog.classList.add('chest-dialog--skip'));
  }

  private openChestReveal(tier: number, items: Item[], opened?: { tier: number; count: number }[], essence = 0): void {
    const r = this.refs;
    const def = CHEST_TIERS[tier];
    if (!def) return;
    const sorted = [...items].sort((a, b) => b.rarity - a.rarity || b.primary.value - a.primary.value);
    const best = sorted[0];
    const bestRarity = best ? RARITIES[best.rarity] : RARITIES[0];
    const big = (best?.rarity ?? 0) >= 3;
    const multi = (opened?.length ?? 0) > 1;
    setText(r.chestTitle, multi ? `${items.length} chests opened` : items.length === 1 ? def.name : `${items.length} ${def.name}s`);
    const state = this.controller.sim.state;
    // Only the items that "Equip upgrades" would actually put on get the badge.
    const upgradeUids = new Set(bestUpgrades(state.inventory, state.equipped).map((item) => item.uid));
    // The first item of each base seen for the first time in this opening gets a Codex badge.
    const firstOfNew = new Set<number>();
    for (const item of sorted) {
      if (this.newCodex.delete(`${item.baseId}:${item.rarity}`)) firstOfNew.add(item.uid);
    }
    this.newCodex.clear();
    r.chestBest.replaceChildren(
      ...(best
        ? [h('span', { class: 'chest-reveal-best-tag' }, [big ? `${bestRarity.label} find!` : 'Best find']), ` ${itemName(best)}`]
        : []),
      ...(essence > 0
        ? [h('span', { class: 'chest-reveal-essence', 'data-testid': 'chest-essence' }, [essenceIcon(), `+${essence} Evolution Essence`])]
        : []),
    );
    r.chestDialog.className = `chest-dialog${big ? ' chest-dialog--big' : ''}`;
    r.chestDialog.style.setProperty('--chest', def.color);
    r.chestDialog.style.setProperty('--best', bestRarity.color);
    r.chestStage.replaceChildren(
      h('span', { class: 'chest-reveal-rays', 'aria-hidden': 'true' }),
      h('span', { class: 'chest-reveal-burst', 'aria-hidden': 'true' }),
      chestArt(def.id, 'chest-art chest-art--reveal'),
      items.length > 1 ? h('span', { class: 'chest-reveal-count' }, [`×${items.length}`]) : '',
    );
    r.chestBody.replaceChildren(
      ...sorted.map((item, idx) => {
        const fx = rarityFx(item.rarity);
        const rarity = RARITIES[item.rarity];
        return h(
          'div',
          {
            class: `reveal-item reveal-item--${fx.className}${idx === 0 ? ' reveal-item--best' : ''}${item.rarity >= 3 ? ' reveal-item--shine' : ''}`,
            'data-testid': 'chest-result',
            style: `--rarity: ${rarity.color}; --fx-glow: ${fx.glow}; --delay: ${Math.min(idx, 14) * 60}ms`,
          },
          [
            idx === 0 && items.length > 1 ? h('span', { class: 'reveal-best-ribbon' }, ['Best']) : '',
            upgradeUids.has(item.uid) ? h('span', { class: 'reveal-upgrade', 'data-testid': 'chest-result-upgrade' }, ['▲ Upgrade']) : '',
            firstOfNew.has(item.uid) ? h('span', { class: 'reveal-codex', 'data-testid': 'chest-result-codex' }, ['New in Codex']) : '',
            gearThumb(item.baseId, item.slot, { className: 'gear-thumb gear-thumb--loot', rarityColor: rarity.color, rarity: item.rarity, eager: true }),
            h('span', { class: 'reveal-rarity' }, [rarity.label]),
            h('span', { class: 'reveal-name' }, [itemName(item)]),
            h('span', { class: 'reveal-stat' }, [`${formatBonus(item.primary.stat, item.primary.value)} ${STAT_INFO[item.primary.stat].label}`]),
          ],
        );
      }),
    );
    // Actions: equip what beats the worn gear, open the same chest again, or just collect.
    const upgrades = bestUpgrades(state.inventory, state.equipped).length;
    r.chestEquip.hidden = upgrades === 0;
    setText(r.chestEquip, upgrades === 1 ? 'Equip upgrade' : `Equip ${upgrades} upgrades`);
    const room = this.controller.sim.cfg.equipment.inventoryCap - state.inventory.length;
    const again = multi ? 0 : Math.min(Math.floor((state.keys[tier] ?? 0) / def.keysRequired), room, items.length);
    r.chestAgain.hidden = again < 1;
    r.chestAgain.dataset.tier = String(tier);
    r.chestAgain.dataset.count = String(again);
    setText(r.chestAgain, again > 1 ? `Open ${again} more` : 'Open another');
    r.chestClose.classList.toggle('chest-collect--quiet', !r.chestEquip.hidden || !r.chestAgain.hidden);
    r.chestModal.hidden = false;
    (r.chestEquip.hidden ? r.chestClose : r.chestEquip).focus();
  }

  /**
   * Gear is a big part of a Guardian's power, and players who never open chests stall near stage 100. When a boss
   * beats the player while chests are waiting, or keys pile up, offer a one-tap way to the Chests tab.
   */
  /** After a failed boss: if the companions lag far behind the Guardian's tapping, say so and offer to open them. */
  /**
   * After a boss wins, one concrete next step with a button that goes straight there (learn an ability, recruit or
   * level a companion, open chests, or Rebirth after a few losses on the same stage).
   */
  private adviseBoss(): void {
    const sim = this.controller.sim;
    const s = sim.state;
    if (s.tower || s.raid || sim !== this.controller.main) return;
    if (this.bossFails.stage !== s.stage) this.bossFails = { stage: s.stage, count: 0 };
    this.bossFails.count += 1;
    const advice = bossAdvice(sim, this.bossFails.count);
    const now = Date.now();
    if (advice.kind === this.lastAdvice.kind && now - this.lastAdvice.at < 60_000) return;
    this.lastAdvice = { kind: advice.kind, at: now };
    const openTab = (tab: string) => {
      this.activeTab = tab;
      this.renderTab();
      this.setExpanded(true);
    };
    if (advice.kind === 'farm') {
      this.toast(`The boss won. ${advice.text}`, 'warn', 5000);
      return;
    }
    const run = () => {
      switch (advice.kind) {
        case 'ability':
        case 'guardian':
          openTab('guardian');
          if (advice.kind === 'ability') this.abilitiesPanel.el.scrollIntoView({ block: 'nearest' });
          break;
        case 'recruit':
        case 'companion':
          openTab('companions');
          break;
        case 'chests':
          this.equipmentScreen.open();
          this.equipmentPanel.showSection('chests');
          this.equipmentPanel.update();
          break;
        case 'rebirth':
          this.openRebirth();
          break;
      }
    };
    this.toast(`The boss won. ${advice.text}`, 'warn', 7000, { label: advice.button, testid: 'boss-advice', run });
  }

  private maybeNudgeCompanions(): boolean {
    const sim = this.controller.sim;
    if (sim.state.tower || !sim.companionsFallingBehind) return false;
    const now = Date.now();
    if (now - this.companionNudgeAt < 240_000) return false;
    this.companionNudgeAt = now;
    this.toast('Your companions are falling behind. Level them up: the Guardian alone cannot keep pace with boss health.', 'warn', 7000, {
      label: 'Level companions',
      testid: 'companion-nudge',
      run: () => {
        this.activeTab = 'companions';
        this.renderTab();
        this.setExpanded(true);
      },
    });
    return true;
  }

  private maybeNudgeChests(reason: 'boss' | 'keys'): void {
    const s = this.controller.sim.state;
    if (s.tower) return;
    const room = this.controller.sim.cfg.equipment.inventoryCap - s.inventory.length;
    if (room <= 0) return;
    let ready = 0;
    let piled = false;
    CHEST_TIERS.forEach((t, i) => {
      const have = s.keys[i] ?? 0;
      ready += Math.floor(have / t.keysRequired);
      if (have >= t.keysRequired * 3) piled = true;
    });
    if (ready === 0 || (reason === 'keys' && !piled)) return;
    const now = Date.now();
    if (now - this.chestNudgeAt < 180_000) return;
    this.chestNudgeAt = now;
    const message =
      reason === 'boss'
        ? `${ready} chest${ready === 1 ? '' : 's'} ready to open. New gear could beat this boss.`
        : `You have ${ready} chest${ready === 1 ? '' : 's'} waiting. Open them for gear.`;
    this.toast(message, 'warn', 6000, {
      label: 'Open chests',
      testid: 'chest-nudge',
      run: () => {
        this.equipmentScreen.open();
        this.equipmentPanel.showSection('chests');
        this.equipmentPanel.update();
      },
    });
  }

  private closeWelcome(): void {
    this.refs.welcomeModal.hidden = true;
    this.controller.dismissOfflineReport();
    this.controller.audio.play('ui');
    this.maybeOpenDaily();
  }

  // ---------------------------------------------------------------- Behaviour

  private bind(): void {
    const r = this.refs;
    const c = this.controller;
    const stop = (e: Event) => e.stopPropagation();
    for (const el of [this.top, this.bottom, r.modal, r.rebirthModal, r.resetModal, r.welcomeModal, r.chestModal]) {
      el.addEventListener('pointerdown', stop);
      el.addEventListener('pointerdown', () => c.audio.unlock(), { once: false });
    }

    // Pointerdown, not click: a parry window is short, and the battlefield must not also take this as a tap.
    r.parryBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      c.audio.unlock();
      c.parryBoss();
    });
    r.bossBtn.addEventListener('click', () => {
      if (c.sim.state.boss.active) c.retreatFromBoss();
      else if (!c.challengeBoss()) this.toast('Defeat more monsters before challenging the boss.', 'info');
    });
    r.buyModes.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-mode]');
      if (!btn) return;
      const raw = btn.dataset.mode!;
      c.setBuyMode((raw === 'max' ? 'max' : Number(raw)) as BuyMode);
      c.audio.play('ui');
    });
    r.buyBtn.addEventListener('click', () => {
      // Using it is the point of the nudge: start the wait over.
      this.levelUpReadySince = performance.now();
      r.buyBtn.classList.remove('buy-btn--nudge');
      if (!c.buyGuardian()) r.buyBtn.classList.add('shake');
      window.setTimeout(() => r.buyBtn.classList.remove('shake'), 300);
    });
    r.nav.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-tab]');
      if (!btn) return;
      const id = btn.dataset.tab!;
      const screen = this.screens[id];
      if (screen) {
        screen.open();
        c.audio.play('ui');
        return;
      }
      if (this.activeTab === id) {
        this.setExpanded(!this.panelExpanded);
      } else {
        this.activeTab = id;
        this.renderTab();
      }
      c.audio.play('ui');
    });
    r.panelToggle.addEventListener('click', () => this.setExpanded(!this.panelExpanded));
    r.hudFold.addEventListener('click', () => {
      this.setHudHidden(!this.hudHidden);
      c.audio.play('ui');
    });

    r.settingsBtn.addEventListener('click', () => this.openSettings());
    r.goal.addEventListener('click', () => {
      c.audio.play('ui');
      this.todayScreen.open();
    });
    r.hubBtn.addEventListener('click', () => this.setHub(Boolean(r.hub.hidden)));
    r.hubScrim.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.setHub(false);
    });
    r.hub.addEventListener('click', (e) => {
      const tile = (e.target as El).closest<HTMLButtonElement>('button[data-hub]');
      if (!tile) return;
      const item = HUB_ITEMS.find((i) => i.id === tile.dataset.hub);
      if (!item) return;
      if (item.locked) {
        tile.classList.add('shake');
        window.setTimeout(() => tile.classList.remove('shake'), 300);
        return;
      }
      this.openMenuPlace(item.id);
      c.audio.play('ui');
    });
    r.closeSettings.addEventListener('click', () => this.closeSettings());
    r.modal.addEventListener('click', (e) => {
      if (e.target === r.modal) this.closeSettings();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!r.chestModal.hidden) r.chestClose.click();
      else if (this.dailyDialog.isOpen) this.dailyDialog.close();
      else if (this.reportDialog?.isOpen) this.reportDialog.close();
      else if (!r.resetModal.hidden) this.closeReset();
      else if (!r.modal.hidden) this.closeSettings();
      else if (!r.rebirthModal.hidden) this.closeRebirth();
      else if (this.arcadeOverlay.isOpen || this.arenaOverlay.isOpen) return;
      else if (!r.hub.hidden) this.setHub(false);
      else {
        const open = Object.values(this.screens).find((screen) => screen.isOpen);
        open?.close();
      }
    });
    r.modal.addEventListener('change', (e) => {
      const input = e.target as HTMLInputElement;
      const key = input.dataset.setting as keyof Settings | undefined;
      if (!key) return;
      if (input.type === 'checkbox') c.updateSettings({ [key]: input.checked } as Partial<Settings>);
      if (key === 'autoBoss') c.sim.setAutoBoss(input.checked);
      if (key === 'autoTap') c.sim.setAutoTap(input.checked);
    });
    r.modal.addEventListener('input', (e) => {
      const input = e.target as HTMLInputElement;
      const key = input.dataset.setting;
      if (input.type === 'range' && (key === 'musicVolume' || key === 'sfxVolume')) {
        c.updateSettings({ [key]: Number(input.value) / 100 });
      }
    });
    r.notation.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-notation]');
      if (!btn) return;
      c.updateSettings({ notation: btn.dataset.notation as Notation });
      this.syncSettings();
    });
    r.musicStyles.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-music-style]');
      const id = btn?.dataset.musicStyle;
      if (!id || !isMusicStyleId(id)) return;
      c.updateSettings({ musicStyle: id });
      this.syncSettings();
      c.audio.unlock();
    });
    r.musicTrack.addEventListener('change', () => {
      const id = (r.musicTrack as HTMLSelectElement).value;
      if (!isMusicTrackId(id)) return;
      c.updateSettings({ musicTrack: id });
      this.syncSettings();
      c.audio.unlock();
    });
    r.tapSounds.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-tap-sound]');
      const id = btn?.dataset.tapSound;
      if (!id || !isTapSound(id)) return;
      c.updateSettings({ tapSound: id });
      this.syncSettings();
      c.audio.unlock();
      c.audio.previewTapSound(id);
    });
    r.saveNow.addEventListener('click', () => {
      if (c.saveNow()) this.toast('Progress saved on this device.', 'good');
    });
    r.resetBtn.addEventListener('click', () => this.openReset());
    r.replayTutorial.addEventListener('click', () => {
      this.closeSettings();
      this.refs.tapHint.classList.add('tap-hint--gone');
      this.tutorial.start(true);
    });

    c.events.on('toast', ({ message, tone }) => this.toast(message, tone));
    c.events.on('settingsChanged', () => this.syncSettings());
    c.events.on('saved', () => this.updateSaveInfo());
    c.events.on('reset', () => {
      for (const screen of Object.values(this.screens)) screen.close();
      this.setHub(false);
      this.skillsUnlocked = null;
      this.hpPercent = -1;
      this.ownedGuardians = null;
      this.bindSimulation();
      this.offerStarter();
      this.riftUI.onModeChanged();
      setClass(this.shell, 'mode-rift', false);
    });
    c.events.on('modeChanged', ({ mode }) => {
      for (const screen of Object.values(this.screens)) screen.close();
      this.setHub(false);
      this.hpPercent = -1;
      this.bindSimulation();
      setClass(this.shell, 'mode-rift', mode === 'rift');
      this.riftUI.onModeChanged();
      this.refreshMonster();
    });
    this.bindSimulation();
  }

  private bindSimulation(): void {
    this.simUnsubs.forEach((u) => u());
    this.simUnsubs = [];
    const bus = this.controller.sim.events;
    const ev = {
      on: <K extends keyof SimEvents>(name: K, handler: (payload: SimEvents[K]) => void): void => {
        this.simUnsubs.push(bus.on(name, handler));
      },
    };
    ev.on('monsterDamaged', ({ ally }) => {
      this.refreshMonster();
      if (ally) return;
      this.refs.tapHint.classList.add('tap-hint--gone');
      this.tutorial.tapped();
    });
    ev.on('monsterKilled', ({ gold }) => {
      this.refreshMonster();
      this.refs.tapHint.classList.add('tap-hint--gone');
      this.floatGold(gold);
    });
    ev.on('bossStarted', ({ monster }) => (this.lastBossMet = { id: monster.defId, name: monster.name }));
    ev.on('chestOpened', ({ items }) => {
      // The first-rare step is paid just before this runs.
      if (!this.rarePaid) return;
      this.rarePaid = false;
      this.firstRare = [...items].sort((a, b) => b.rarity - a.rarity)[0] ?? null;
    });
    ev.on('firstStep', ({ id, reward }) => this.celebrateFirst(id, reward));
    ev.on('menuOpened', ({ ids }) => this.announceMenu(ids));
    ev.on('stageAdvanced', ({ newHighest, from, to }) => {
      if (!newHighest) return;
      this.bestStageAt = Date.now();
      if (this.controller.sim === this.controller.main && !this.controller.main.state.tower) {
        const story = REALM_STORIES.find((st) => storyUnlockStage(st.realmId) >= from && storyUnlockStage(st.realmId) < to);
        if (story) {
          this.toast(`New realm story unlocked: ${story.title}`, 'good', 7000, {
            label: 'Read',
            testid: 'story-read',
            run: () => {
              this.journalScreen.open();
              this.journalPanel.openStory(story.realmId);
            },
          });
        }
      }
      const preview = this.controller.sim.rebirthPreview();
      if (!preview.allowed) return;
      const step = 10;
      if (preview.skillPoints >= this.rebirthNudgeAt + step) {
        this.rebirthNudgeAt = preview.skillPoints - (preview.skillPoints % step);
        this.toast(`Rebirth would now give ${preview.skillPoints} skill points. Rebirth when you get stuck.`, 'info');
      }
    });
    ev.on('rebirthed', () => {
      this.rebirthNudgeAt = 0;
      this.bestStageAt = Date.now();
      this.bossFails = { stage: 0, count: 0 };
      // A Rebirth is the happiest moment in the game: let the new run settle, then let Apple ask for a rating.
      window.setTimeout(() => {
        if (document.visibilityState === 'visible' && askForReview()) this.controller.analytics?.track('review_asked', { rebirths: this.controller.main.state.rebirths });
      }, 6000);
    });
    ev.on('guardianStar', ({ guardianId, stars }) => {
      const name = getCharacter(guardianId)?.name ?? 'Your Guardian';
      this.toast(`${name} earned star ${stars}: +${Math.round(stars * BALANCE.guardianStars.goldPerStar * 100)}% gold while fighting.`, 'good', 5000);
    });
    ev.on('companionEvolved', ({ companionId, tier }) => {
      const form = evolvedForm(companionId, tier);
      const label = evolutionTierDef(tier)?.label ?? 'Evolved';
      this.toast(`${label}! ${form?.name ?? 'Your companion'} joins the fight, stronger for good.`, 'good');
    });
    ev.on('ascended', ({ stars, ascensions }) => {
      this.rebirthNudgeAt = 0;
      this.toast(`Ascension ${ascensions}: +${stars} Ascension Stars. Spend them on Constellations in Skills.`, 'good');
    });
    ev.on('codexFound', ({ baseId, rarity }) => this.newCodex.add(`${baseId}:${rarity}`));
    ev.on('autoSalvaged', ({ count, dust }) => this.toast(`Pack full: auto-salvaged ${count} item${count === 1 ? '' : 's'} for ${dust} Gear Dust.`, 'info'));
    ev.on('chestOpened', ({ tier, items, opened, essence }) => this.openChestReveal(tier, items, opened, essence ?? 0));
    ev.on('keyFound', ({ tier }) => {
      // Wooden to Silver keys are common: the key count on the Equipment tab and the chest nudge cover them.
      if (tier >= 3 || !this.taught('key')) this.toast(`${CHEST_TIERS[tier].keyName} found. Open chests in the Gear tab.`, 'good');
      this.maybeNudgeChests('keys');
    });
    ev.on('bossFailed', ({ reason }) => {
      if (reason === 'timeout') {
        this.adviseBoss();
        this.maybeHintRest();
      }
      else if (!this.maybeNudgeCompanions()) this.maybeNudgeChests('boss');
    });
    ev.on('monsterSpawned', ({ monster }) => {
      const def = monster.special ? getSpecialDef(monster.special) : null;
      if (def) this.banner(def.name, 'A special monster appears. Defeat it before it flees.', 'special');
    });
    ev.on('raidStarted', ({ bossId, tier }) => {
      for (const screen of Object.values(this.screens)) screen.close();
      this.setHub(false);
      const world = getWorldBoss(bossId);
      const boss = getRaidBoss(bossId) ?? world;
      this.banner(
        boss ? `${boss.name}, ${boss.title}` : 'Raid Boss',
        `${world ? 'World Boss' : 'Guild Raid'}, tier ${tier}. Your main run waits until the attempt ends.`,
        'boss',
      );
    });
    ev.on('raidEnded', ({ points, medals, attemptId, killed }) => {
      if (attemptId?.startsWith('wb:')) {
        this.banner(killed ? 'World Boss staggered!' : 'World Boss attack over', `${points} points for the world`, 'realm');
      } else {
        this.banner(killed ? 'Raid Boss staggered!' : 'Raid attempt over', `${points} Raid Points${attemptId ? ` · +${medals} Raid Medals` : ' (practice)'}`, 'realm');
      }
      this.toast('Your main run is back.', 'info');
    });
    ev.on('towerStarted', ({ mode, floor }) => {
      this.banner(getTowerModeDef(mode)?.name ?? 'Tower', `Floor ${floor}. Your main run waits until you leave.`, 'realm');
    });
    ev.on('bossPhase', ({ name, description }) => this.banner(name, description, 'boss'));
    ev.on('bossLastStand', ({ name, description }) => this.banner(name, description, 'fail'));
    ev.on('bossAbility', ({ ability }) => this.toast(`${ability.name}: ${ability.description}`, 'warn'));
    ev.on('flowTip', ({ id }) => this.toast(FLOW_TIPS[id], 'good'));
    ev.on('eliteFled', ({ trait }) => this.toast(`The ${ELITE_TRAIT_INFO[trait].label} Elite got away.`, 'warn'));
    ev.on('bossTellMissed', () => {
      // Teach once per boss: the canvas already shows the heal.
      const uid = this.controller.sim.state.monster?.uid ?? -1;
      if (uid === this.lastTellToast) return;
      this.lastTellToast = uid;
      this.toast('The boss recovered health. Tap PARRY while it winds up.', 'warn');
    });
    ev.on('bossBarrierBroken', ({ kind, remaining }) => {
      const noun = BARRIER_NOUN[kind];
      this.toast(remaining > 0 ? `A ${noun} breaks. ${remaining} left.` : `The last ${noun} breaks. The boss is open.`, 'good');
    });
    ev.on('bossRebirth', ({ monster, share }) => {
      this.banner('Eternal Rebirth', `${monster.name} rises again with ${Math.round(share * 100)}% of its health.`, 'boss');
    });
    ev.on('bossBanished', ({ companionId, seconds }) => {
      const name = COMPANIONS.find((c) => c.id === companionId)?.name ?? 'A companion';
      this.toast(`${name} is banished for ${seconds}s and cannot strike.`, 'warn');
    });
    ev.on('cosmeticEarned', ({ id }) => {
      const name = getExclusiveCosmetic(id)?.name ?? id;
      this.banner('Cosmetic unlocked', `${name}. Equip it from the Shop.`, 'realm');
    });
    ev.on('titleEarned', ({ id }) => {
      const name = getTitleDef(id)?.name ?? id;
      this.banner('Title earned', name, 'realm');
    });
    ev.on('towerFloorCleared', ({ floor, first, crystals }) => {
      if (first && crystals > 0) this.toast(`Floor ${floor} cleared for the first time: +${crystals} Realm Crystals.`, 'good');
    });
    ev.on('towerEnded', ({ mode, floor, crystals, reason }) => {
      const name = getTowerModeDef(mode)?.name ?? 'Tower';
      const title = reason === 'cleared' ? `${TOWER_FINALES[mode].name} defeated` : reason === 'defeated' ? 'Time is up' : 'Climb over';
      this.banner(title, `${name}: floor ${floor} · +${crystals} Realm Crystals`, reason === 'cleared' ? 'realm' : 'stage');
      this.toast('Your main run is back.', 'info');
    });
    ev.on('specialFound', ({ kind }) => {
      const def = getSpecialDef(kind);
      if (def) this.toast(`${def.name} defeated: ${def.reward}`, 'good');
    });
    ev.on('monsterSpawned', ({ monster }) => {
      const ev = this.controller.sim.seasonEvent?.event;
      if (monster.seasonal === 'boss' && ev) this.toast(ev.bossToast.replace('{boss}', monster.name).replace('{currency}', ev.currency.many), 'good');
    });
    ev.on('seasonClaimed', () => this.toast(`${activeSeasonEvent(Date.now())?.event.shortName ?? 'Event'} reward claimed.`, 'good'));
    ev.on('specialFled', ({ kind }) => {
      const def = getSpecialDef(kind);
      if (def) this.toast(`${def.name} escaped.`, 'warn');
    });
    ev.on('questCompleted', ({ id, period }) => {
      const quest = (period === 'daily' ? DAILY_QUESTS : WEEKLY_QUESTS).find((q) => q.id === id);
      this.addNews('quests', quest?.name ?? id);
    });
    ev.on('corruptionSeal', ({ tier, realmId, seals }) => {
      const realm = REALMS.find((x) => x.id === realmId);
      this.toast(`Seal earned: ${realm?.name ?? 'Realm'} · Corruption ${romanTier(tier)}. ${seals} Seal${seals === 1 ? '' : 's'}: +${Math.round((this.controller.main.sealDamage - 1) * 100)}% damage in the realms`, 'good');
    });
    ev.on('bestiaryRank', ({ id, rank }) => {
      const name = getMonsterDef(id).name;
      if (rank > 1) this.addNews('ranks', `${name} reached ${BESTIARY_RANKS[rank - 1]}`);
      else this.addNews('pages', name);
    });
    ev.on('achievementUnlocked', ({ id }) => {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      this.addNews('achievements', def?.name ?? id);
    });
    ev.on('guardianUpgraded', () => {
      this.refs.gLevel.classList.remove('pop');
      void this.refs.gLevel.offsetWidth;
      this.refs.gLevel.classList.add('pop');
    });
  }

  private floatGold(amount: Parameters<typeof formatNumber>[0]): void {
    const el = h('span', { class: 'gold-float', 'aria-hidden': 'true' }, [`+${this.fmt(amount)}`]);
    this.refs.goldPill.append(el);
    el.addEventListener('animationend', () => el.remove());
  }

  private setHudHidden(hidden: boolean): void {
    this.hudHidden = hidden;
    setClass(this.bottom, 'hud-bottom--hidden', hidden);
    const fold = this.refs.hudFold;
    fold.setAttribute('aria-expanded', String(!hidden));
    fold.setAttribute('aria-label', hidden ? 'Show menu' : 'Hide menu');
    fold.replaceChildren(icon(hidden ? 'chevronUp' : 'chevronDown', 'icon'));
    this.notifyLayout();
  }

  private setExpanded(on: boolean): void {
    this.panelExpanded = on;
    setClass(this.refs.panel, 'panel--expanded', on);
    this.refs.panelToggle.setAttribute('aria-expanded', String(on));
    this.refs.panelToggle.setAttribute('aria-label', on ? 'Collapse panel' : 'Expand panel');
  }

  private renderTab(): void {
    const r = this.refs;
    const tab = TABS.find((t) => t.id === this.activeTab)!;
    for (const btn of r.nav.querySelectorAll<HTMLButtonElement>('button[data-tab]')) {
      const active = btn.dataset.tab === tab.id;
      setClass(btn, 'nav-btn--active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    }
    setText(r.panelTitle, tab.label);
    r.panelBody.replaceChildren();
    r.panelBody.classList.remove('tab-enter');
    void r.panelBody.offsetWidth;
    r.panelBody.classList.add('tab-enter');
    if (tab.id === 'companions') {
      r.panelBody.append(this.companionsPanel.el);
      this.companionsPanel.update();
      return;
    }
    r.panelBody.append(r.guardianPanel);
    this.refreshGuardian(true);
  }

  /** A brand-new player gets the coach card once; anyone further along can replay it from Settings. */
  /**
   * A player without a starter picks one first; the tutorial follows. Browser tests skip the picker (a starter is
   * picked for them) unless the page was opened with `?pick`.
   */
  private offerStarter(): void {
    if (this.controller.sim.state.cosmetics.starter) {
      this.offerTutorial();
      return;
    }
    if (import.meta.env.MODE === 'e2e' && !new URLSearchParams(location.search).has('pick')) {
      this.controller.chooseStarter(DEFAULT_CHARACTER);
      this.offerTutorial();
      return;
    }
    this.starterPicker.open();
  }

  /** Announces Guardians that joined since the last check (stage, Rebirth, Tower, bosses). */
  private checkNewGuardians(): void {
    if (!this.controller.sim.state.cosmetics.starter) return;
    const owned = this.controller.sim.ownedGuardians();
    const now = new Set(owned.map((c) => c.id));
    const before = this.ownedGuardians;
    this.ownedGuardians = now;
    if (!before) return;
    for (const def of owned) {
      if (before.has(def.id) || def.unlock.kind === 'vault') continue;
      this.banner('New Guardian', `${def.name} joins you. Switch to them in Equipment.`, 'level');
    }
  }

  private offerTutorial(): void {
    const paid = this.controller.main.state.onboarding.paid;
    if (this.tutorial.done || LESSON_STEPS.every((id) => paid.includes(id))) return;
    this.refs.tapHint.classList.add('tap-hint--gone');
    this.tutorial.start();
  }

  /** Opens Settings, on a given tab (sign-in buttons elsewhere open Account) or where the player left it. */
  private openSettings(tab?: SettingsTab): void {
    if (tab) this.showSettingsTab(tab);
    this.syncSettings();
    this.giftCodePanel?.update();
    this.updateSaveInfo();
    this.refreshRunStats();
    this.refs.modal.hidden = false;
    this.refs.closeSettings.focus();
    this.controller.audio.play('ui');
  }

  private closeSettings(): void {
    this.refs.modal.hidden = true;
    this.refs.settingsBtn.focus();
  }

  private syncSettings(): void {
    const s = this.controller.settings;
    for (const input of this.refs.modal.querySelectorAll<HTMLInputElement>('input[data-setting]')) {
      const key = input.dataset.setting as keyof Settings;
      if (input.type === 'checkbox') input.checked = Boolean(s[key]);
      else input.value = String(Math.round((s[key] as number) * 100));
    }
    for (const btn of this.refs.notation.querySelectorAll<HTMLButtonElement>('button')) {
      btn.setAttribute('aria-checked', String(btn.dataset.notation === s.notation));
    }
    for (const btn of this.refs.musicStyles.querySelectorAll<HTMLButtonElement>('button')) {
      btn.setAttribute('aria-checked', String(btn.dataset.musicStyle === s.musicStyle));
    }
    setText(this.refs.musicStyleHint, MUSIC_STYLES.find((m) => m.id === s.musicStyle)?.hint ?? '');
    const track = this.refs.musicTrack as HTMLSelectElement;
    const recorded = s.musicStyle === 'recorded';
    const plays = recorded || Boolean(VOICINGS[s.musicStyle].composed);
    const mode = recorded ? 'recorded' : 'songs';
    if (track.dataset.mode !== mode) {
      track.dataset.mode = mode;
      const ids: string[] = recorded ? RECORDING_IDS : SONG_IDS;
      track.replaceChildren(
        h('option', { value: 'auto' }, ['Follow the realm (default)']),
        ...ids.map((id) => h('option', { value: id }, [recorded ? RECORDINGS[id as RecordingId].title : SONGS[id as SongId].name])),
      );
    }
    const shown = [...track.options].some((o) => o.value === s.musicTrack) ? s.musicTrack : 'auto';
    track.value = shown;
    track.disabled = !plays;
    let trackHint: string;
    if (!plays) trackHint = 'This style plays generated notes instead of songs. Choose another style to pick a track.';
    else if (isRecordingId(shown)) trackHint = `${RECORDINGS[shown].hint}. By ${RECORDINGS[shown].author}, CC0.`;
    else if (isSongId(shown)) trackHint = SONGS[shown].hint;
    else if (recorded) trackHint = 'Each realm plays its own recording, with battle music for bosses. Free CC0 tracks by independent composers.';
    else trackHint = 'Each realm plays its own song. Pick one to hear it in every realm.';
    setText(this.refs.musicTrackHint, trackHint);
    for (const btn of this.refs.tapSounds.querySelectorAll<HTMLButtonElement>('button')) {
      btn.setAttribute('aria-checked', String(btn.dataset.tapSound === s.tapSound));
    }
    setText(this.refs.tapSoundHint, TAP_SOUNDS.find((t) => t.id === s.tapSound)?.hint ?? '');
    document.documentElement.classList.toggle('reduced-effects', s.reducedEffects);
  }

  private updateSaveInfo(): void {
    const at = this.controller.saves.lastSavedAt;
    const err = this.controller.saves.lastError;
    const place = nativeApp() ? 'on this phone' : 'in this browser';
    const when = at ? new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'not yet';
    setText(
      this.refs.saveInfo,
      err
        ? `Saving failed: ${err}`
        : this.controller.cloud?.signedIn
          ? `Progress is saved ${place} (last saved ${when}) and backed up to your cloud save.`
          : `Progress is saved only ${place} (last saved ${when}). It can be lost if ${nativeApp() ? 'the app is deleted' : 'browser data is cleared'}.${this.controller.cloud ? ' Sign in above to back it up.' : ''}`,
    );
  }

  private refreshRunStats(): void {
    const st = this.controller.sim.state.stats;
    const n = (v: Parameters<typeof formatNumber>[0]) => formatNumber(v, { notation: this.controller.settings.notation });
    const rows: [string, string][] = [
      ['Monsters defeated', n(st.kills)],
      ['Bosses defeated', n(st.bossesDefeated)],
      ['Taps', n(st.taps)],
      ['Critical hits', n(st.crits)],
      ['Gold earned', n(st.totalGoldEarned)],
      ['Play time', formatDuration(st.playTimeSeconds)],
      ['Rebirths', n(this.controller.sim.state.rebirths)],
      ['Offline monster kills', n(st.offlineKills)],
      ['Special monsters defeated', n(st.specialsDefeated)],
    ];
    this.refs.statsList.replaceChildren(...rows.flatMap(([k, v]) => [h('dt', {}, [k]), h('dd', {}, [v])]));
  }

  // ---------------------------------------------------------------- Per-frame refresh

  private frame(t: number): void {
    requestAnimationFrame((tt) => this.frame(tt));
    if (t - this.lastFrame < 50) return;
    this.lastFrame = t;
    this.refreshHud();
    this.riftUI.frame();
    this.refreshMonster();
    this.refreshAbilities();
    if (!this.refs.modal.hidden) this.refreshRunStats();
    // Portrait tracks loadout even while browsing other tabs / the equipment screen.
    this.refreshGuardian(false);
    if (this.activeTab === 'companions') this.companionsPanel.update();
    if (this.equipmentScreen.isOpen) {
      this.equipmentPanel.update();
      this.equipmentScreen.setMeta(this.equipmentPanel.headline());
    }
    if (this.guardiansScreen.isOpen) {
      this.guardiansPanel.update();
      this.guardiansScreen.setMeta(this.guardiansPanel.headline());
    }
    if (t - this.guardianCheckAt >= 1000) {
      this.guardianCheckAt = t;
      this.checkNewGuardians();
    }
    if (this.pathsScreen.isOpen) {
      this.pathsPanel.update();
      this.pathsScreen.setMeta(this.pathsPanel.headline());
    }
    this.refreshSkillsNav();
    if (this.journalScreen.isOpen) {
      this.journalPanel.update();
      this.journalScreen.setMeta(this.journalPanel.headline());
    }
    if (this.arcadeScreen.isOpen) {
      this.arcadePanel.update();
      this.arcadeScreen.setMeta(this.arcadePanel.headline());
    }
    if (this.shopScreen.isOpen) {
      this.shopPanel.update();
      this.shopScreen.setMeta(this.shopPanel.headline());
    }
    if (this.seasonScreen.isOpen) {
      this.seasonPanel.update();
      this.seasonScreen.setMeta(this.seasonPanel.headline());
    }
    if (this.vaultOverlay.isOpen) this.vaultOverlay.update();
    if (this.towerScreen.isOpen) {
      this.towerPanel.update();
      this.towerScreen.setMeta(this.towerPanel.headline());
    }
    if (t - this.journalNavAt >= 500) {
      this.journalNavAt = t;
      // The Bestiary has ~85 pages: twice a second is plenty while it is open.
      if (this.corruptionScreen.isOpen) {
        this.corruptionPanel.update();
        this.corruptionScreen.setMeta(this.corruptionPanel.headline());
      }
      if (this.bestiaryScreen.isOpen) {
        this.bestiaryPanel.update();
        this.bestiaryScreen.setMeta(this.bestiaryPanel.headline());
      }
      this.refreshJournalNav();
      this.refreshNavHints(t);
    }
  }

  /** The screens that open from the bottom bar, keyed by their tab id. */
  private get screens(): Record<string, ScreenOverlay> {
    return {
      equipment: this.equipmentScreen,
      guardians: this.guardiansScreen,
      paths: this.pathsScreen,
      journal: this.journalScreen,
      bestiary: this.bestiaryScreen,
      corruption: this.corruptionScreen,
      arcade: this.arcadeScreen,
      shop: this.shopScreen,
      today: this.todayScreen,
      worldboss: this.worldBossScreen,
      event: this.seasonScreen,
      ranks: this.leaderboardScreen,
      guilds: this.guildScreen,
      tower: this.towerScreen,
    };
  }

  /**
   * The worn exclusive portrait border, drawn as a CSS frame that follows the square portrait. The painted border
   * art is round, so it no longer overlays the portrait (it still shows on the cosmetic's own card).
   */
  private applyPortraitBorder(frame: HTMLElement, border: string | undefined): void {
    for (const [id, cls] of Object.entries(PORTRAIT_BORDER_CLASS)) setClass(frame, cls, border === id);
    setClass(frame, 'is-painted-border', false);
    frame.querySelector('.portrait-eternity-art')?.remove();
  }

  private arenaHeadline(): string {
    const main = this.controller.main;
    if (main.arenaLockReason()) return `Opens at stage ${main.cfg.arena.unlock.stage}`;
    const a = main.state.arena;
    return `${leagueOf(a.rating).name} · ${main.arenaFightsLeft()} fights left`;
  }

  /** A dot on the Journal button while quests or achievements wait to be claimed. */
  private refreshJournalNav(): void {
    const ready = this.journalPanel.claimableCount() > 0;
    const bestiaryReady = this.bestiaryPanel.claimableCrystals() > 0;
    const daily = this.dailyDialog.available;
    const eventTile = this.refs.hub.querySelector<HTMLElement>('button[data-hub="event"]')!;
    const eventOn = !!activeSeasonEvent(Date.now());
    this.refreshMenuPlaces(eventOn);
    const eventReady = eventOn && this.menuOpen('event') && this.seasonPanel.ready;
    setClass(eventTile, 'hub-ready', eventReady);
    const today = this.todayPanel.readyCount() > 0;
    setClass(this.refs.hub.querySelector<HTMLElement>('button[data-hub="today"]')!, 'hub-ready', today);
    setClass(this.refs.hubBtn, 'hub-ready', ready || daily || eventReady || bestiaryReady || today || this.newPlaces().length > 0);
    if (this.todayScreen.isOpen) this.todayPanel.update();
    if (this.tutorial.active) this.tutorial.refresh();
    if (this.firstRare && this.refs.chestModal.hidden) this.celebrateRare();
    this.refreshGoal();
    setClass(this.refs.hub.querySelector<HTMLElement>('button[data-hub="bestiary"]')!, 'hub-ready', bestiaryReady);
    setClass(this.refs.hub.querySelector<HTMLElement>('button[data-hub="journal"]')!, 'hub-ready', ready);
    if (!this.refs.hub.hidden) this.refreshHubSubs();
  }

  private buildHub(): void {
    const r = this.refs;
    r.hubScrim = h('div', { class: 'hub-scrim', hidden: '' });
    const tile = (item: HubDef): El => {
      const sub = h('span', { class: 'hub-sub', 'data-testid': `hub-sub-${item.id}` });
      this.hubSubs[item.id] = sub;
      const el = h(
        'button',
        {
          class: `hub-tile${item.locked ? ' hub-tile--locked' : ''}${item.id === 'today' ? ' hub-tile--wide' : item.id === 'corruption' ? ' hub-tile--wide hub-tile--slim' : ''}`,
          type: 'button',
          'data-hub': item.id,
          'data-testid': `hub-${item.id}`,
          ...(item.locked ? { 'aria-disabled': 'true' } : {}),
        },
        [icon(item.icon, 'icon hub-icon'), h('span', { class: 'hub-text' }, [h('span', { class: 'hub-label' }, [item.label]), sub])],
      );
      if (item.id === 'event') {
        const slot = el.firstElementChild as HTMLElement;
        const label = el.querySelector('.hub-label') as El;
        const drawn = slot.innerHTML;
        // Named and drawn for whichever event is running, so one event can follow another without an update.
        this.dressEventTile = () => {
          const season = activeSeasonEvent(Date.now());
          if (!season) return;
          setText(label, season.event.shortName);
          fillArtSlot(slot, 'season', season.event.art.gift, drawn);
          this.seasonScreen.setTitle(season.name);
        };
        onPaintedArtReady(this.dressEventTile);
      }
      if (item.locked) el.append(icon('lock', 'icon hub-lock'));
      const tag = h('span', { class: 'hub-new', hidden: '', 'data-testid': `hub-new-${item.id}` }, ['New']);
      this.hubNew[item.id] = tag;
      el.append(tag);
      return el;
    };
    r.hubMore = h('p', { class: 'hub-more', hidden: '', 'data-testid': 'hub-more' });
    r.hub = h('div', { class: 'hub-menu', role: 'group', 'aria-label': 'More places', hidden: '', 'data-testid': 'hub-menu' }, [
      ...HUB_GROUPS.map((g) =>
        h('section', { class: `hub-group hub-group--${g.id}` }, [
          h('h3', { class: 'hub-group-title' }, [g.title]),
          h('div', { class: 'hub-grid' }, HUB_ITEMS.filter((i) => i.group === g.id).map(tile)),
        ]),
      ),
      r.hubMore,
    ]);
  }

  // ---------------------------------------------------------------- A new player's way in

  private menuOpen(id: MenuPlaceId): boolean {
    return this.wholeMenu || this.controller.main.state.onboarding.menuOpen.includes(id);
  }

  /** Opened places the player can use now but has not visited yet. */
  private newPlaces(): MenuPlaceId[] {
    if (this.wholeMenu) return [];
    return this.controller.main.state.onboarding.menuNew.filter((id) => this.placeUsable(id));
  }

  /** The event page only exists while an event runs, and online places need online accounts. */
  private placeUsable(id: MenuPlaceId): boolean {
    if (id === 'event' && !activeSeasonEvent(Date.now())) return false;
    return !HUB_ITEMS.find((i) => i.id === id)?.locked;
  }

  private refreshMenuPlaces(eventOn: boolean): void {
    this.dressEventTile();
    const fresh = new Set(this.newPlaces());
    for (const item of HUB_ITEMS) {
      const tile = this.refs.hub.querySelector<HTMLElement>(`button[data-hub="${item.id}"]`)!;
      tile.hidden = !this.menuOpen(item.id) || (item.id === 'event' && !eventOn);
      this.hubNew[item.id]!.hidden = !fresh.has(item.id);
    }
    for (const group of this.refs.hub.querySelectorAll<HTMLElement>('.hub-group')) group.hidden = !group.querySelector('.hub-tile:not([hidden])');
    const next = this.wholeMenu ? null : comingUp(this.controller.main).unlock;
    this.refs.hubMore.hidden = !next;
    if (next) setText(this.refs.hubMore, `More opens as you climb. Next: ${next.label} at stage ${next.stage}.`);
  }

  private openMenuPlace(id: MenuPlaceId): void {
    this.setHub(false);
    this.controller.visitMenuPlace(id);
    if (id === 'arena') this.arenaOverlay.open();
    else this.screens[id]?.open();
  }

  private announceMenu(ids: MenuPlaceId[]): void {
    const places = ids.filter((id) => this.placeUsable(id));
    if (this.wholeMenu || places.length === 0) return;
    const names = places.map((id) => (id === 'event' ? activeSeasonEvent(Date.now())?.event.shortName : undefined) ?? MENU_PLACE_LABEL[id]);
    this.toast(`New in the menu: ${names.join(', ')}`, 'good', 7000, {
      label: 'Take a look',
      testid: 'menu-new-go',
      run: () => (places.length === 1 ? this.openMenuPlace(places[0]!) : this.setHub(true)),
    });
  }

  private rewardText(r: FirstStepReward): string {
    const parts: string[] = [];
    if (r.gold.gt(0)) parts.push(`${this.fmt(r.gold)} gold`);
    if (r.crystals > 0) parts.push(`${r.crystals} Realm Crystals`);
    if (r.woodenKeys > 0) parts.push(`${r.woodenKeys} Wooden Keys`);
    if (r.gearDust > 0) parts.push(`${r.gearDust} Gear Dust`);
    return parts.join(' and ');
  }

  private celebrateFirst(id: FirstStepId, reward: FirstStepReward): void {
    const pay = `+${this.rewardText(reward)}`;
    if (id === 'level') this.toast(`First level up: ${pay}`, 'good', 3500);
    else if (id === 'chest') this.toast(`First chest opened: ${pay}`, 'good', 3500);
    else if (id === 'rare') this.rarePaid = true;
    else if (id === 'hire') {
      const def = COMPANIONS.find((c) => (this.controller.main.state.companions[c.id] ?? 0) > 0) ?? COMPANIONS[0]!;
      this.celebrate({
        kicker: 'First companion',
        title: `${def.name} joins you`,
        detail: pay,
        art: h('img', { class: 'celebration-face', src: companionPortraitUrl(def.id), alt: '' }),
        color: '#9fb4ff',
      });
    } else if (id === 'boss') {
      const boss = this.lastBossMet;
      this.celebrate({ kicker: 'First boss defeated', title: boss?.name ?? 'Victory', detail: pay, onBattlefield: true, art: boss ? monsterPortrait(boss.id) : icon('skull', 'icon') });
    }
  }

  private celebrateRare(): void {
    const item = this.firstRare;
    this.firstRare = null;
    if (!item) return;
    const rarity = RARITIES[item.rarity]!;
    this.celebrate({
      kicker: `First ${rarity.label} item`,
      title: itemName(item),
      detail: `+${this.rewardText(this.controller.main.firstStepReward('rare'))} to upgrade it`,
      art: gearThumb(item.baseId, item.slot, { rarityColor: rarity.color, rarity: item.rarity, eager: true }),
      color: rarity.color,
    });
  }

  private celebrate(card: Parameters<Celebration['show']>[0]): void {
    this.celebration.show(card);
    this.tutorial.refresh();
    this.controller.audio.play('realm');
    haptic('success');
  }

  private openTab(tab: string): void {
    this.activeTab = tab;
    this.renderTab();
    this.setExpanded(true);
  }

  private openChests(): void {
    this.equipmentScreen.open();
    this.equipmentPanel.showSection('chests');
    this.equipmentPanel.update();
  }

  /** What the tutorial's lessons point at and how far along each one is. */
  private tutorialHost(): TutorialHost {
    const r = this.refs;
    const c = this.controller;
    const nav = (id: string) => r.nav.querySelector<HTMLElement>(`button[data-tab="${id}"]`);
    const first = COMPANIONS[0]!;
    const gold = (cost: Decimal) => `Gold ${this.fmt(Decimal.min(c.main.state.gold, cost).floor())} / ${this.fmt(cost)}`;
    return {
      target: (id) => {
        switch (id) {
          case 'level':
            return this.activeTab === 'guardian' ? r.buyBtn : nav('guardian');
          case 'hire':
            return this.activeTab === 'companions' ? r.panelBody.querySelector<HTMLElement>(`[data-companion="${first.id}"]`) : nav('companions');
          case 'boss':
            return c.main.state.bossFailed ? r.bossBtn : null;
          case 'chest':
            return this.equipmentScreen.isOpen ? this.equipmentScreen.el.querySelector<HTMLElement>('[data-chest-open="0"]') : nav('equipment');
          case 'menu':
            return r.hubBtn;
          default:
            return null;
        }
      },
      done: (id) => c.main.state.onboarding.paid.includes(id),
      progress: (id) => {
        const s = c.main.state;
        if (id === 'level') return gold(c.main.quoteGuardian(1).cost);
        if (id === 'hire') return gold(companionRecruitCost(first, c.main.cfg));
        if (id === 'chest') return `Keys ${Math.min(s.keys[0] ?? 0, CHEST_TIERS[0]!.keysRequired)} / ${CHEST_TIERS[0]!.keysRequired}`;
        return s.bossFailed ? 'Level up, then try again' : `Monsters ${s.killsThisStage} / ${c.main.cfg.stage.monstersPerStage}`;
      },
      reward: (id) => this.rewardText(c.main.firstStepReward(id)),
      shortcut: (id) => {
        if (id === 'level' && this.activeTab !== 'guardian') return { label: 'Show me', run: () => this.openTab('guardian') };
        if (id === 'hire' && this.activeTab !== 'companions') return { label: 'Show me', run: () => this.openTab('companions') };
        if (id === 'chest') return { label: 'Open chests', run: () => this.openChests() };
        return null;
      },
      hushed: () => c.main.state.boss.active || this.celebration.active,
    };
  }

  /** Once a day, when the climb has stalled well into a visit: a good place to stop, and what will be waiting. */
  private maybeHintRest(): void {
    const c = this.controller;
    if (c.sim !== c.main || c.main.state.tower || c.main.state.raid) return;
    const KEY = 'tap-guardians.rest-hint';
    const now = Date.now();
    const today = new Date(now).toDateString();
    try {
      const shownToday = localStorage.getItem(KEY) === today;
      if (!restHintDue({ visitSeconds: (now - this.visitAt) / 1000, stalledSeconds: (now - this.bestStageAt) / 1000, shownToday }, BALANCE.restHint)) return;
      localStorage.setItem(KEY, today);
    } catch {
      return;
    }
    // After the boss advice has had its moment.
    window.setTimeout(() => {
      this.toast('A good place to rest. Your team keeps earning gold while you are away.', 'info', 9000, {
        label: 'What is waiting',
        testid: 'rest-go',
        run: () => {
          this.todayScreen.open();
          this.todayPanel.showNext();
        },
      });
    }, 7500);
  }

  /** The build number; five quick taps mark this device as a tester's, so its play is not counted with real players'. */
  private buildTag(): El {
    const text = () => `Build ${__BUILD__}${isTester() ? ' · tester device' : ''}`;
    const btn = h('button', { class: 'build-tag', type: 'button', 'data-testid': 'build-tag' }, [text()]);
    let taps: number[] = [];
    btn.addEventListener('click', () => {
      const now = Date.now();
      taps = [...taps.filter((t) => now - t < 3000), now];
      if (taps.length < 5) return;
      taps = [];
      setTester(!isTester());
      setText(btn, text());
      this.toast(isTester() ? 'Tester device: play here is left out of the player statistics.' : 'This device counts as a player again.', 'info', 4000);
    });
    return btn;
  }

  private setHub(open: boolean): void {
    const r = this.refs;
    if (Boolean(r.hub.hidden) === !open) return;
    r.hub.hidden = !open;
    r.hubScrim.hidden = !open;
    r.hubBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      this.refreshHubSubs();
      this.controller.audio.play('ui');
    }
  }

  private refreshHubSubs(): void {
    setText(this.hubSubs.today, this.todayPanel.headline());
    setText(this.hubSubs.worldboss, this.worldBossPanel.headline());
    setText(this.hubSubs.event, this.seasonPanel.headline());
    setText(this.hubSubs.journal, this.journalPanel.headline());
    setText(this.hubSubs.bestiary, this.bestiaryPanel.headline());
    setText(this.hubSubs.corruption, this.corruptionPanel.headline());
    setText(this.hubSubs.arena, this.arenaHeadline());
    setText(this.hubSubs.arcade, this.arcadePanel.headline());
    setText(this.hubSubs.shop, this.shopPanel.headline());
    setText(this.hubSubs.ranks, this.leaderboardPanel.headline());
    setText(this.hubSubs.guilds, this.guildPanel.headline());
  }

  /**
   * Red dots on the tabs that have something worth doing right now: a companion to recruit, an ability to learn, a
   * chest to open. The Level up button also starts to pulse when the player could afford it for a few seconds but
   * has not used it, so a new player is never left wondering what to do next.
   */
  private refreshNavHints(now: number): void {
    const c = this.controller;
    const s = c.sim.state;
    const nav = (id: string) => this.refs.nav.querySelector<HTMLButtonElement>(`button[data-tab="${id}"]`);
    const recruit = COMPANIONS.some((def) => !(def.id in s.companions) && canRecruit(def, s.companions) && s.gold.gte(companionRecruitCost(def, c.sim.cfg)));
    const learn = ABILITIES.some((def) => {
      const q = c.sim.quoteAbility(def.id);
      return !!q && q.level === 0 && q.unlocked && q.affordable;
    });
    const room = s.inventory.length < c.sim.cfg.equipment.inventoryCap;
    const chest = room && CHEST_TIERS.some((tier, i) => (s.keys[i] ?? 0) >= tier.keysRequired);
    const set = (id: string, on: boolean) => {
      const btn = nav(id);
      if (btn) setClass(btn, 'nav-btn--ready', on && this.activeTab !== id);
    };
    set('companions', recruit || (s.bossFailed && c.sim.companionsFallingBehind));
    set('guardian', learn);
    set('equipment', chest);

    const affordable = c.sim.quoteGuardian(c.buyMode).affordable;
    if (!affordable) this.levelUpReadySince = 0;
    else if (this.levelUpReadySince === 0) this.levelUpReadySince = now;
    setClass(this.refs.buyBtn, 'buy-btn--nudge', affordable && now - this.levelUpReadySince > 4000);
  }

  /** The Skills tab appears once the Rebirth stage has been reached (or a Rebirth has already happened), so its Guardian can be fought with the goal in view. */
  private refreshSkillsNav(): void {
    const s = this.controller.sim.state;
    const unlocked = s.rebirths > 0 || s.highestStage >= BALANCE.rebirth.stage;
    const btn = this.refs.nav.querySelector<HTMLButtonElement>('button[data-tab="paths"]');
    if (btn) {
      if (btn.hidden === unlocked) btn.hidden = !unlocked;
      const allowed = unlocked && this.controller.sim.rebirthPreview().allowed;
      setClass(btn, 'nav-btn--ready', allowed);
      setClass(btn, 'nav-btn--pulse', allowed && this.rebirthWorthIt());
    }
    if (unlocked && this.skillsUnlocked === false) {
      this.toast(`The Skills tab is open. Defeat the Realm Guardian on stage ${BALANCE.rebirth.stage} to Rebirth.`, 'good');
    }
    this.skillsUnlocked = unlocked;
  }

  /**
   * Rebirth pays off once the run has stalled: no new best stage for a few minutes, or several boss losses in a row
   * on the same stage. Before that, climbing further earns more skill points.
   */
  private rebirthWorthIt(): boolean {
    const s = this.controller.main.state;
    if (s.tower || !this.controller.main.rebirthPreview().allowed) return false;
    const stalled = this.bestStageAt > 0 && Date.now() - this.bestStageAt > BALANCE.rebirth.stallMinutes * 60_000;
    return stalled || (this.bossFails.stage === s.stage && this.bossFails.count >= 3);
  }

  private fmt(v: Parameters<typeof formatNumber>[0]): string {
    return formatNumber(v, { notation: this.controller.settings.notation });
  }

  private refreshHud(): void {
    const r = this.refs;
    const s = this.controller.sim.state;
    const tower = s.tower;
    const rift = this.controller.mode === 'rift';
    setText(r.stageLabel, tower ? 'FLOOR' : rift ? 'RIFT' : 'STAGE');
    setText(r.stage, String(tower ? tower.floor : s.stage));
    setText(r.highest, tower ? `Best ${s.towers[tower.mode].best}` : rift ? `of ${RIFT_STAGES}` : `Best ${s.highestStage}`);
    const realm = tower && s.monster ? REALMS.find((x) => x.id === s.monster?.realmId) ?? realmForStage(s.stage) : realmForStage(s.stage);
    const tier = tower || s.raid ? 0 : corruptionTier(s.stage);
    setText(r.realm, rift ? `The Rift · Section ${Math.ceil(s.stage / 10)}` : tier > 0 ? `${realm.name} · Corruption ${romanTier(tier)}` : realm.name);
    this.shell.style.setProperty('--realm-accent', realm.palette.accent);
    setText(r.gold, this.fmt(s.gold));
    const gs = this.controller.sim.guardianStats;
    setText(r.statTap, this.fmt(gs.tapDamage));
    setText(r.statCrit, `${formatPercent(gs.critChance, 0)} · x${gs.critMultiplier.toFixed(1)}`);
    const companionDps = Object.keys(s.companions).reduce((sum, id) => sum.add(this.controller.sim.companionDps(id)), new Decimal(0));
    setText(r.statDps, companionDps.gt(0) ? this.fmt(companionDps) : 'None yet');
    this.bumpOnGain(r.crystals, s.realmCrystals.toNumber());
    setText(r.crystals, this.fmt(s.realmCrystals));
    const keys = s.keys.reduce((a, b) => a + b, 0);
    this.bumpOnGain(r.keys, keys);
    setText(r.keys, String(keys));
    const keyBadge = r.keys.parentElement;
    if (keyBadge) setClass(keyBadge, 'nav-key-badge--empty', keys <= 0);
    setClass(r.trialPill, 'hidden', !tower);
    if (tower) setText(r.trialPill, `${getTowerModeDef(tower.mode)?.name ?? 'Tower'} · floor ${tower.floor}${tower.floor > TOWER_FLOORS ? ' · endless' : ` of ${TOWER_FLOORS}`}`);

    const boss = s.boss.active;
    setClass(r.timer, 'hidden', !boss);
    setClass(r.pips, 'hidden', boss);
    const pipEls = r.pips.children;
    const need = this.controller.sim.cfg.stage.monstersPerStage;
    const filled = Math.floor((Math.max(0, s.killsThisStage) * pipEls.length) / Math.max(1, need));
    for (let i = 0; i < pipEls.length; i++) setClass(pipEls[i] as El, 'on', i < filled);
    if (boss) {
      const frac = s.boss.duration > 0 ? s.boss.timeLeft / s.boss.duration : 0;
      r.timerFill.style.transform = `scaleX(${Math.max(0, Math.min(1, frac))})`;
      setText(r.timerText, `${s.boss.timeLeft.toFixed(1)}s`);
      setClass(r.timer, 'urgent', s.boss.timeLeft <= 10);
      setText(r.progressLabel, tower ? (tower.floor > TOWER_FLOORS ? `Floor ${tower.floor} · endless` : `Floor ${tower.floor} of ${TOWER_FLOORS}`) : '');
    } else if (s.bossFailed) {
      const left = Math.max(0, BALANCE.stage.autoBossRetryKills - s.farmKillsSinceFail);
      setText(r.progressLabel, s.settings.autoBoss ? `Auto retry in ${left}` : 'Boss ready');
    } else {
      setText(r.progressLabel, rift ? `${Math.min(s.killsThisStage, need)}/${need} to clear the stage` : `${Math.min(s.killsThisStage, need)}/${need} until ${isRealmGuardianStage(s.stage) ? 'Realm Guardian' : 'boss'}`);
    }

    const tell = this.controller.sim.bossTell;
    const winding = !!tell && tell.windup > 0;
    setClass(r.parryBtn, 'hidden', !winding);
    if (winding && tell) r.parryBtn.style.setProperty('--p', String(Math.max(0, Math.min(1, tell.windup / Math.max(0.01, tell.window)))));
    setClass(r.staggerTag, 'hidden', !tell || tell.stagger <= 0);
    this.refreshFlow();

    let label = '';
    let mode = 'none';
    if (boss) {
      label = tower ? 'Leave' : 'Retreat';
      mode = 'retreat';
    } else if (this.controller.sim.canChallengeBoss) {
      label = 'Fight Boss';
      mode = 'fight';
    }
    setText(r.bossBtn, label);
    r.bossBtn.dataset.mode = mode;
    setClass(r.bossBtn, 'hidden', mode === 'none');
  }

  /** The combo bar and the realm boss's trick. */
  private refreshFlow(): void {
    const r = this.refs;
    const { flow, state } = this.controller.sim;
    const c = BALANCE.flow.combo;
    const fury = !!flow && flow.fury > 0;
    const combo = flow ? Math.floor(flow.combo) : 0;
    setClass(r.combo, 'hidden', !fury && combo < 5);
    setClass(r.combo, 'combo--fury', fury);
    setClass(r.furyGlow, 'fury-glow--on', fury);
    if (flow) {
      r.comboFill.style.transform = `scaleX(${fury ? flow.fury / c.furySeconds : combo / c.full})`;
      setText(r.comboLabel, fury ? `FURY! ${Math.ceil(flow.fury)}s` : `Combo ${combo}`);
    }
    const trick = state.monster?.phase === 'alive' ? flow?.trick : null;
    setClass(r.trick, 'hidden', !trick);
    if (!trick) return;
    setText(r.trickName, trick.def.name);
    setText(r.trickText, trick.def.text);
    setText(r.trickCount, trick.tapsNeeded > 0 ? `${trick.tapsLeft} ${trick.tapsLeft === 1 ? 'tap' : 'taps'} to go` : `${Math.ceil(trick.timeLeft)}s left`);
    r.trick.style.setProperty('--trick', `#${trick.def.color.toString(16).padStart(6, '0')}`);
  }

  private refreshFight(m: MonsterState | null): void {
    const r = this.refs;
    const fight = m?.fight;
    const finale = m?.raid ? (getRaidBoss(m.raid.bossId)?.fight ?? null) : m?.tower?.finale ? TOWER_FINALES[m.tower.mode].fight : null;
    setClass(r.fightStatus, 'hidden', !fight || !finale);
    if (!fight || !finale) {
      r.fightStatus.replaceChildren();
      return;
    }
    const parts = [`Phase ${fight.phase + 1}: ${finale.phases[fight.phase].name}`];
    const barrier = fight.barrier;
    if (barrier) {
      const noun = BARRIER_NOUN[barrier.kind];
      parts.push(`${barrier.count} ${barrier.count === 1 ? noun : `${noun}s`} (${barrier.hitsEach - barrier.hits} hits)`);
    }
    if (fight.shield.gt(0)) parts.push(`Shield ${this.fmt(fight.shield.ceil())}`);
    if (fight.wrathTimer > 0) parts.push(`Wrath ${Math.ceil(fight.wrathTimer)}s`);
    if (fight.judgmentTimer > 0) parts.push(`Judgment ${Math.ceil(fight.judgmentTimer)}s`);
    if (fight.realityTimer > 0) parts.push(`Collapse ${Math.ceil(fight.realityTimer)}s`);
    if (fight.prisonTimer > 0) parts.push(`Prison ${Math.ceil(fight.prisonTimer)}s`);
    if (fight.banishTimer > 0 && fight.banishedCompanion) {
      const name = COMPANIONS.find((c) => c.id === fight.banishedCompanion)?.name ?? 'Ally';
      parts.push(`${name} ${Math.ceil(fight.banishTimer)}s`);
    }
    if (!fight.rebirthUsed && finale.abilities.some((a) => a.kind === 'eternal-rebirth' && fight.phase >= a.fromPhase)) parts.push('Rebirth ready');
    if (fight.lastStand) parts.push(finale.lastStand.name);
    const next = parts.map((text) => h('span', { class: 'fight-chip' }, [text]));
    const prev = Array.from(r.fightStatus.children).map((el) => el.textContent ?? '');
    if (prev.length === next.length && prev.every((t, i) => t === parts[i])) return;
    r.fightStatus.replaceChildren(...next);
  }

  private refreshMonster(): void {
    const r = this.refs;
    const m = this.controller.sim.state.monster;
    this.refreshFight(m);
    if (!m) {
      setText(r.monsterName, '');
      setClass(r.bossTag, 'hidden', true);
      setClass(this.top, 'hud-top--boss', false);
      return;
    }
    setText(r.monsterName, m.trait === 'swift' && m.phase === 'alive' ? `${m.name} · flees in ${Math.ceil(m.fleeTimer)}s` : m.name);
    setClass(r.monsterName, 'monster-name--elite', !!m.trait);
    setClass(r.bossTag, 'hidden', !m.isBoss);
    // In a boss fight the boss tag takes the realm line's place, so the name stays centred under it.
    setClass(this.top, 'hud-top--boss', m.isBoss);
    setClass(r.bossTag, 'boss-tag--guardian', !!m.ascendant);
    setText(r.bossLabel, m.raid ? `RAID BOSS · TIER ${m.raid.tier}` : m.tower?.finale ? 'TOWER BOSS' : m.ascendant ? 'REALM GUARDIAN' : 'BOSS');
    setClass(r.hpBar, 'hp-bar--boss', m.isBoss);
    const pct = m.maxHp.gt(0) ? Math.max(0, Math.min(1, m.hp.div(m.maxHp).toNumber())) : 0;
    if (pct !== this.hpPercent) {
      const rising = pct > this.hpPercent;
      this.hpPercent = pct;
      r.hpFill.style.transform = `scaleX(${pct})`;
      setClass(r.hpTrail, 'instant', rising);
      r.hpTrail.style.transform = `scaleX(${pct})`;
      r.hpBar.setAttribute('aria-valuenow', String(Math.round(pct * 100)));
    }
    setText(r.hpText, `${this.fmt(m.hp.ceil())} / ${this.fmt(m.maxHp)}`);
  }

  private refreshGuardian(force: boolean): void {
    const r = this.refs;
    const c = this.controller;
    const s = c.sim.state;
    const stats = c.sim.guardianStats;
    const quote = c.sim.quoteGuardian(c.buyMode);
    const hero = getCharacter(c.character) ?? getCharacter(DEFAULT_CHARACTER)!;
    setText(r.gName, hero.name);
    r.guardianPanel.style.setProperty('--accent', `#${hero.accent.toString(16).padStart(6, '0')}`);
    const loadout = loadoutForGuardian(hero);
    const portraitKey = `${hero.id}|${s.cosmetics.profileBorder ?? ''}`;
    if (force || this.portraitKey !== portraitKey) {
      const canvas = r.portrait as HTMLCanvasElement;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Only lock the key once the painted body actually drew — otherwise keep retrying each frame.
        if (drawGuardianPortrait(ctx, 160, loadout)) this.portraitKey = portraitKey;
        else this.portraitKey = '';
      }
    }
    this.applyPortraitBorder(r.changeHero, s.cosmetics.profileBorder);
    setText(r.gLevel, `Lv ${s.guardianLevel}`);
    setText(r.gDamage, `${this.fmt(stats.tapDamage)} damage per tap`);
    setText(r.gMilestone, `Lv ${stats.nextMilestone}: damage x${BALANCE.guardian.milestoneMultiplier}`);
    for (const btn of r.buyModes.querySelectorAll<HTMLButtonElement>('button')) {
      btn.setAttribute('aria-checked', String(btn.dataset.mode === String(c.buyMode)));
    }
    const maxed = quote.levels === 0;
    setText(r.buyLevels, maxed ? 'Max level' : `Level up +${quote.levels}`);
    setText(r.buyCost, maxed ? '—' : this.fmt(quote.cost));
    setClass(r.buyBtn, 'buy-btn--ready', quote.affordable);
    r.buyBtn.setAttribute('aria-disabled', String(!quote.affordable));
    if (force || this.panelExpanded) {
      const rows: [string, string][] = [
        ['Tap damage', this.fmt(stats.tapDamage)],
        ['Critical chance', formatPercent(stats.critChance)],
        ['Critical damage', `x${stats.critMultiplier.toFixed(1)}`],
        ['Next milestone', `Level ${stats.nextMilestone}`],
      ];
      const html = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
      if (r.gStats.innerHTML !== html) r.gStats.innerHTML = html;
    }
    this.abilitiesPanel.update();
  }
}
