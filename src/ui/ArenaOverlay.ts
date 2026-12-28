import {
  seasonDaysLeft,
  seasonLabel,
  ARENA,
  ARENA_SHOP,
  type ArenaShopItem,
  COMPANION_KITS,
  LEAGUES,
  ROLE_LABEL,
  SYNERGIES,
  teamSynergies,
  fighterName,
  kitOf,
  leagueOf,
  type ArenaFighter,
  type ArenaKit,
  type ArenaTeam,
  type BotOpponent,
  type Difficulty,
} from '../content/arena';
import { getCharacter } from '../content/characters';
import { getExclusiveCosmetic } from '../content/cosmetics';
import { getTitleDef } from '../content/titles';
import type { ArenaBoard } from '../cloud/ArenaOnline';
import { COMPANIONS, companionPortraitUrl } from '../content/companions';
import { evolvedForm } from '../content/evolutions';
import { REALMS } from '../content/realms';
import type { GameController } from '../game/GameController';
import { ArenaReplay, type ArenaBattle, type ArenaEvent, type ArenaUnit } from '../simulation/arena/ArenaBattle';
import { h, icon, setClass, setText, type El } from './dom';
import { ArenaStage } from './arenaStage';

/** The painted battlefields fights rotate between (ui/arena/<id>.webp). */
const ARENA_FLOORS = ['arena-floor-sky', 'arena-floor-ember', 'arena-floor-grove'];
import { paintGuardian } from './GuardiansPanel';
import { realmBackdropUrl } from './monsterPortrait';
import { fillArtSlot, paintedUrl } from './paintedArt';
import { paintedCosmeticPreviewUrl } from '../rendering/art/paintedFx';

type View = 'hall' | 'battle' | 'result';

const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: 'Easy', fair: 'Fair', hard: 'Hard' };

interface CardRefs {
  root: El;
  hp: HTMLElement;
  hpText: El;
  shield: HTMLElement;
  energy: HTMLElement;
  status: El;
  unit: ArenaUnit;
  lastHp: number;
}

/** Painted art for a fighter: the companion's card (or its evolved form), or the Guardian painted to a canvas. */
function fighterArt(f: ArenaFighter, className: string): El {
  if (f.kind === 'guardian') {
    const canvas = h('canvas', { class: `${className} arena-art--guardian`, width: '180', height: '220', 'aria-hidden': 'true' }) as HTMLCanvasElement;
    const def = getCharacter(f.id);
    if (def) {
      let tries = 0;
      const paint = () => {
        if (!canvas.isConnected && tries > 0) return;
        if (!paintGuardian(canvas, def) && tries++ < 40) window.setTimeout(paint, 250);
      };
      paint();
    }
    return canvas;
  }
  const evolved = f.evolution >= 2 ? paintedUrl('companions/evolved', `${f.id}-${f.evolution}`) : null;
  const img = h('img', { class: className, src: evolved ?? companionPortraitUrl(f.id), alt: '', draggable: 'false' }) as HTMLImageElement;
  img.addEventListener('error', () => {
    if (evolved && !img.src.endsWith('-card.jpg')) img.src = companionPortraitUrl(f.id);
    else img.style.visibility = 'hidden';
  });
  return img;
}

function displayName(f: ArenaFighter): string {
  if (f.kind === 'companion' && f.evolution >= 2) return evolvedForm(f.id, f.evolution)?.name ?? fighterName(f);
  return fighterName(f);
}

function stars(n: number): El {
  return h('span', { class: 'arena-stars', 'aria-label': `${n} stars` }, [h('span', { class: 'arena-stars__n' }, [String(n)]), h('span', { class: 'arena-stars__glyph', 'aria-hidden': 'true' }, ['★'])]);
}

/**
 * The Arena, a mode of its own over the game: the hall (league, team, three opponents, shop) and the 4-versus-4
 * fight, where taps charge the ultimates and tapping a ready portrait fires one. The fight itself runs in
 * `GameController` (ArenaBattle on the fixed step); this screen draws it and forwards taps and casts.
 */
export class ArenaOverlay {
  readonly el: El;
  private readonly controller: GameController;
  private view: View = 'hall';
  /** The season board, once fetched (online only). */
  private board: ArenaBoard | null = null;
  private poolSeen = -1;
  private readonly title: El;
  private readonly tokens: El;
  private readonly backBtn: HTMLButtonElement;
  private readonly hall: El;
  private readonly battleEl: El;
  private readonly resultEl: El;
  private readonly sheet: El;
  private cards = new Map<number, CardRefs>();
  private raf = 0;
  private offEvents: (() => void) | null = null;
  private lastSound = 0;
  private timerEl: El | null = null;
  private overtimeEl: El | null = null;
  private fxLayer: El | null = null;
  /** The painted battlefield under the bars and numbers. */
  private stage: ArenaStage | null = null;
  private stageSize = '';
  private teamBars: [HTMLElement, HTMLElement] | null = null;
  private banner: El | null = null;
  private prompt: El | null = null;
  /** Auto-cast: ready ultimates fire on their own after a short beat. Remembered on this device. */
  private autoCast = true;
  private readySince = new Map<number, number>();
  /** A best-win replay being watched (no taps, no result). */
  private replay: { r: ArenaReplay; acc: number; last: number; done: boolean } | null = null;

  constructor(controller: GameController) {
    this.controller = controller;
    try {
      // On unless switched off: a new player who never taps a glowing ally loses almost every fight.
      this.autoCast = localStorage.getItem('tap-guardians.arena-auto') !== '0';
    } catch {
      /* private mode: off */
    }
    this.title = h('h2', { class: 'screen-title', id: 'arena-title' }, ['Arena']);
    this.tokens = h('span', { class: 'arena-tokens', 'data-testid': 'arena-tokens' });
    this.backBtn = h('button', { class: 'screen-back', type: 'button', 'data-testid': 'arena-back', 'aria-label': 'Back' }, [icon('close', 'icon icon--sm'), h('span', {}, ['Back'])]) as HTMLButtonElement;
    this.backBtn.addEventListener('click', () => this.back());
    // data-scroll: the input guard blocks touch dragging everywhere else, so without it the hall can't scroll on phones.
    this.hall = h('div', { class: 'screen-body arena-hall', 'data-scroll': '', 'data-testid': 'arena-hall' });
    this.battleEl = h('div', { class: 'arena-battle', hidden: '', 'data-testid': 'arena-battle' });
    this.resultEl = h('div', { class: 'arena-result', hidden: '', 'data-testid': 'arena-result' });
    this.sheet = h('div', { class: 'arena-sheet', hidden: '', 'data-scroll': '', 'data-testid': 'arena-sheet' });
    this.sheet.addEventListener('click', (e) => {
      if (e.target === this.sheet) this.closeSheet();
    });
    this.el = h('section', { class: 'screen arena-screen', hidden: '', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'arena-title', 'data-testid': 'arena-screen' }, [
      h('header', { class: 'screen-head' }, [this.backBtn, this.title, this.tokens]),
      this.hall,
      this.battleEl,
      this.resultEl,
      this.sheet,
    ]);
    this.el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      controller.audio.unlock();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || this.el.hidden) return;
      e.preventDefault();
      if (!this.sheet.hidden) this.closeSheet();
      else this.back();
    });
  }

  get isOpen(): boolean {
    return !this.el.hidden;
  }

  open(): void {
    this.el.hidden = false;
    if (this.controller.arena && !this.controller.arena.recorded) this.showBattle();
    else this.showHall();
    this.refreshOnline();
  }

  /** Fetches online opponents and the season board; redraws the hall if they changed while it is showing. */
  private refreshOnline(): void {
    const online = this.controller.arenaOnline;
    if (!online || online.missing) return;
    const redraw = () => {
      if (this.isOpen && this.view === 'hall' && !this.replay) this.showHall();
    };
    void this.controller.refreshArenaOnline().then(() => {
      if (this.poolSeen !== this.controller.arenaPoolVersion) {
        this.poolSeen = this.controller.arenaPoolVersion;
        redraw();
      }
    });
    void online
      .board()
      .then((b) => {
        this.board = b;
        redraw();
      })
      .catch(() => undefined);
    void this.refreshFriends().then((changed) => {
      if (changed) redraw();
    });
  }

  /** Fetches each friend's current name, rating and Guardian, one at a time. True when anything changed. */
  private async refreshFriends(): Promise<boolean> {
    const online = this.controller.arenaOnline;
    const main = this.controller.main;
    if (!online || online.missing) return false;
    let changed = false;
    for (const f of [...main.state.arena.friends]) {
      try {
        const p = await online.team(f.id);
        if (!p) continue;
        const guardian = p.team[0]?.id ?? f.guardian;
        if (p.name !== f.name || p.rating !== f.rating || guardian !== f.guardian) {
          main.updateArenaFriend(f.id, { name: p.name, rating: p.rating, guardian });
          changed = true;
        }
      } catch {
        return changed;
      }
    }
    return changed;
  }

  /** Looks a player up by code or id and saves them as a friend. */
  private async addFriend(code: string, btn?: HTMLButtonElement): Promise<void> {
    const online = this.controller.arenaOnline;
    if (!online || online.missing) return;
    if (btn) btn.disabled = true;
    let p = null;
    try {
      p = await online.team(code);
    } catch {
      /* message below */
    }
    if (btn) btn.disabled = false;
    if (!this.isOpen || this.view !== 'hall') return;
    if (!p) {
      this.controller.audio.play('denied');
      this.challengeMsg('No posted team has that code. Check it with your friend; their team appears once they have fought in the Arena while signed in.');
      return;
    }
    const main = this.controller.main;
    if (main.isArenaFriend(p.id)) {
      this.challengeMsg(`${p.name} is already one of your friends.`);
      return;
    }
    if (!main.addArenaFriend({ id: p.id, name: p.name, rating: p.rating, guardian: p.team[0]?.id ?? '' })) {
      this.challengeMsg(`Your friends list is full (${ARENA.maxFriends}). Remove someone first.`);
      return;
    }
    this.controller.audio.play('upgrade');
    this.showHall();
    this.challengeMsg(`${p.name} added to your friends.`);
  }

  /** Saved friends: Guardian, rating, and buttons to challenge or remove them. */
  private friendsList(): El[] {
    const main = this.controller.main;
    const friends = main.state.arena.friends;
    if (!friends.length) {
      return [h('p', { class: 'setting-hint arena-friends__empty', 'data-testid': 'arena-friends-empty' }, ['No friends saved yet. Enter a friend\'s code and tap Add friend, or add a player from your match history.'])];
    }
    return [
      h(
        'ul',
        { class: 'arena-friends', 'data-testid': 'arena-friends' },
        friends.map((f, i) => {
          const remove = h('button', { type: 'button', class: 'mini-btn arena-friends__remove', 'data-testid': `arena-friend-remove-${i}`, 'aria-label': `Remove ${f.name}` }, ['Remove']) as HTMLButtonElement;
          remove.addEventListener('click', () => {
            if (remove.dataset.confirm !== '1') {
              remove.dataset.confirm = '1';
              setText(remove, 'Sure?');
              return;
            }
            main.removeArenaFriend(f.id);
            this.showHall();
          });
          return h('li', { class: 'arena-friends__row', 'data-testid': `arena-friend-${i}` }, [
            h('span', { class: 'arena-friends__who' }, [
              h('strong', {}, [f.name]),
              h('span', {}, [[getCharacter(f.guardian)?.name ?? '', `rating ${f.rating}`, leagueOf(f.rating).name].filter(Boolean).join(' · ')]),
            ]),
            this.challengeBtn(f.id, f.name, `arena-friend-challenge-${i}`),
            remove,
          ]);
        }),
      ),
    ];
  }

  close(): void {
    this.leaveBattle();
    this.closeSheet();
    this.el.hidden = true;
  }

  private back(): void {
    if (this.replay) {
      this.showHall();
      return;
    }
    if (this.view === 'battle' && this.controller.arena && !this.controller.arena.recorded) {
      this.confirmForfeit();
      return;
    }
    if (this.view === 'hall') this.close();
    else this.showHall();
  }

  private updateTokens(): void {
    const a = this.controller.main.state.arena;
    this.tokens.replaceChildren(icon('flag', 'icon icon--sm'), h('span', {}, [`${a.tokens.toLocaleString('en-US')} tokens`]));
  }

  // ---------------------------------------------------------------- hall

  showHall(): void {
    this.leaveBattle();
    this.view = 'hall';
    this.hall.hidden = false;
    this.battleEl.hidden = true;
    this.resultEl.hidden = true;
    setText(this.title, 'Arena');
    this.updateTokens();
    const main = this.controller.main;
    const lock = main.arenaLockReason();
    if (lock) {
      this.hall.replaceChildren(
        h('div', { class: 'arena-locked', 'data-testid': 'arena-locked' }, [
          h('img', { class: 'arena-locked__art', src: `${import.meta.env.BASE_URL}assets/ui/menu-arena.webp`, alt: '', draggable: 'false' }),
          h('h3', {}, ['The Arena is closed']),
          h('p', {}, [lock]),
          h('p', { class: 'setting-hint' }, [
            'In the Arena, your Guardian and three companions fight other teams 4 against 4, with abilities made only for the Arena. Taps charge your ultimates; tap a glowing fighter to unleash one.',
          ]),
        ]),
      );
      return;
    }
    const a = main.state.arena;
    const league = leagueOf(a.rating);
    const next = LEAGUES.find((l) => l.from > a.rating);
    const left = main.arenaFightsLeft();
    const team = main.arenaTeam();
    const teamRow = h('div', { class: 'arena-team', 'data-testid': 'arena-team' }, team.fighters.map((f, i) => this.teamCard(f, i)));
    const offers = h(
      'div',
      { class: 'arena-offers' },
      main.arenaOffers().map((o) => this.offerCard(o, left)),
    );
    this.hall.replaceChildren(
      h('div', { class: `arena-league arena-league--${league.id}`, 'data-testid': 'arena-league' }, [
        this.leagueBadge(league.id, league.name),
        h('div', { class: 'arena-league__text' }, [
          h('strong', {}, [`${league.name} League`]),
          h('span', { 'data-testid': 'arena-rating' }, [`Rating ${a.rating}${next ? ` · ${next.from - a.rating} to ${next.name}` : ''}`]),
          h('span', { class: 'arena-league__record' }, [`${count(a.wins, 'win')} · ${count(a.losses, 'loss', 'losses')}${a.streak > 1 ? ` · ${a.streak} win streak` : ''} · best ${a.best}`]),
        ]),
        h('div', { class: 'arena-league__fights', 'data-testid': 'arena-fights' }, [h('strong', {}, [String(left)]), h('span', {}, [`of ${ARENA.fightsPerDay} fights today`])]),
      ]),
      ...this.payoutCard(),
      this.seasonCard(),
      h('h3', { class: 'arena-h' }, ['Your team']),
      h('p', { class: 'setting-hint' }, ['Tap a companion to swap them. Stars come from levels and evolutions; each adds a little health and attack.']),
      teamRow,
      this.synergyList(team),
      ...this.bestWinCard(),
      h('h3', { class: 'arena-h' }, ['Opponents']),
      ...this.onlineNote(),
      left > 0 ? offers : h('p', { class: 'arena-empty' }, ['No fights left today. New fights arrive tomorrow.']),
      ...this.boardSection(),
      ...this.challengeSection(),
      ...this.historySection(),
      h('h3', { class: 'arena-h' }, ['Arena shop']),
      this.shop(),
      h('h3', { class: 'arena-h' }, ['How it works']),
      h('ul', { class: 'arena-rules' }, [
        h('li', {}, ['Fighters attack on their own. Every tap on the battlefield charges your whole team\'s ultimates.']),
        h('li', {}, ['When a fighter glows, tap them to unleash their ultimate. Timing wins fights.']),
        h('li', {}, [`Fights last up to ${ARENA.fightSeconds} seconds. From ${ARENA.overtimeFrom} seconds, Overtime makes every hit stronger.`]),
        h('li', {}, ['Wins raise your rating and pay Arena Tokens; harder opponents and win streaks pay more.']),
        h('li', {}, [
          'Each week pays tokens for the best league you reached. Seasons last a calendar month: the best league you reached pays tokens, Gold and up a title, Diamond and up the Champion\'s Laurel border, and your rating moves halfway back to 1000.',
        ]),
      ]),
    );
  }

  /** A finished week's or season's payout, shown once. */
  private payoutCard(): El[] {
    const main = this.controller.main;
    const p = main.state.arena.lastPayout;
    if (!p) return [];
    const league = LEAGUES.find((l) => l.id === p.league)?.name ?? p.league;
    const extras: string[] = [`${p.tokens} Arena Tokens`];
    if (p.title) extras.push(`the title “${getTitleDef(p.title)?.name ?? p.title}”`);
    if (p.cosmetic) extras.push(getExclusiveCosmetic(p.cosmetic)?.name ?? p.cosmetic);
    const ok = h('button', { type: 'button', class: 'mini-btn mini-btn--primary', 'data-testid': 'arena-payout-ok' }, ['Nice']);
    ok.addEventListener('click', () => {
      main.dismissArenaPayout();
      this.showHall();
    });
    const head = p.kind === 'season' ? `The ${seasonLabel(p.id)} season is over` : 'Weekly Arena reward';
    const body =
      p.kind === 'season'
        ? `You reached ${league} League. Rewards: ${extras.join(', ')}. Your rating starts the new season at ${p.rating ?? main.state.arena.rating}.`
        : `Your best league last week was ${league}: ${extras.join(', ')}.`;
    return [h('div', { class: 'arena-payout', 'data-testid': 'arena-payout' }, [h('strong', {}, [head]), h('p', {}, [body]), ok])];
  }

  /** The current season and week. */
  private seasonCard(): El {
    const main = this.controller.main;
    const a = main.state.arena;
    const now = Date.now();
    const best = leagueOf(a.seasonBest);
    const week = leagueOf(a.weekBest);
    const weekTokens = ARENA.season.weeklyTokens[LEAGUES.indexOf(week)] ?? 0;
    return h('div', { class: 'arena-season', 'data-testid': 'arena-season' }, [
      h('strong', {}, [`${seasonLabel(a.season)} season · ${seasonDaysLeft(now)} days left`]),
      h('span', {}, [`Season best ${a.seasonBest} (${best.name})`]),
      h('span', {}, [a.weekFights > 0 ? `This week: ${week.name} · ${weekTokens} tokens when the week ends` : 'Fight this week to earn a weekly reward.']),
    ]);
  }

  /** Whether real players' teams are in the offers, and the player's defence record. */
  private onlineNote(): El[] {
    const online = this.controller.arenaOnline;
    if (!online || online.missing) return [];
    if (!online.signedIn) {
      return [h('p', { class: 'setting-hint', 'data-testid': 'arena-online-note' }, ['Sign in from Settings to post your team so other players can fight it. Real players\' teams appear here as Player opponents when any are near your rating.'])];
    }
    const me = this.board?.me;
    const record = me && me.defenses > 0 ? ` It has held ${me.held} of ${me.defenses} attacks this season.` : '';
    return [h('p', { class: 'setting-hint', 'data-testid': 'arena-online-note' }, [`Your team is posted for other players to fight.${record} Player opponents are real teams, played by the Arena AI.`])];
  }

  /** This season's top ten and the player's place. */
  private boardSection(): El[] {
    const b = this.board;
    if (!b || !b.top.length) return [];
    const rows = b.top.slice(0, 10).map((r) =>
      h('li', { class: `arena-board__row${r.you ? ' arena-board__row--you' : ''}` }, [
        h('span', { class: 'arena-board__rank' }, [`#${r.rank}`]),
        h('span', { class: 'arena-board__name' }, [r.name]),
        h('span', { class: 'arena-board__guardian' }, [getCharacter(r.guardian)?.name ?? '']),
        h('span', { class: 'arena-board__rating' }, [String(r.rating)]),
        ...(r.id && !r.you ? [this.challengeBtn(r.id, r.name, `arena-challenge-${r.rank}`)] : []),
      ]),
    );
    const me = b.me && !b.top.slice(0, 10).some((r) => r.you) ? [h('p', { class: 'setting-hint' }, [`You: #${b.me.rank} of ${b.players} · rating ${b.me.rating}`])] : [];
    return [h('h3', { class: 'arena-h' }, ['Season board']), h('ol', { class: 'arena-board', 'data-testid': 'arena-board' }, rows), ...me];
  }

  /** A small Challenge button that fetches one player's team and starts a practice fight against it. */
  private challengeBtn(code: string, name: string, testid: string): El {
    const b = h('button', { type: 'button', class: 'mini-btn arena-board__challenge', 'data-testid': testid, 'aria-label': `Challenge ${name}` }, ['Challenge']) as HTMLButtonElement;
    b.addEventListener('click', () => void this.challenge(code, b));
    return b;
  }

  private async challenge(code: string, btn?: HTMLButtonElement): Promise<void> {
    const online = this.controller.arenaOnline;
    if (!online || online.missing) return;
    if (btn) btn.disabled = true;
    let p = null;
    try {
      p = await online.team(code);
    } catch {
      /* falls through to the message below */
    }
    if (btn) btn.disabled = false;
    if (!this.isOpen || this.view !== 'hall') return;
    if (!p) {
      this.controller.audio.play('denied');
      this.challengeMsg('No posted team has that code. Check it with your friend; their team appears once they have fought in the Arena while signed in.');
      return;
    }
    if (!this.controller.startArenaChallenge(p)) return;
    this.controller.audio.play('bossAppear');
    this.showBattle();
  }

  private challengeMsg(text: string): void {
    const el = this.hall.querySelector('[data-testid="arena-challenge-msg"]');
    if (el) el.textContent = text;
  }

  /** Practice fights against a chosen player: your code to share, and a box for a friend's code. */
  private challengeSection(): El[] {
    const online = this.controller.arenaOnline;
    if (!online || online.missing) return [];
    const input = h('input', {
      type: 'text',
      class: 'arena-code__input',
      'data-testid': 'arena-code-input',
      maxlength: '8',
      placeholder: 'Friend\'s code',
      autocomplete: 'off',
      spellcheck: 'false',
      'aria-label': 'Friend\'s challenge code',
    }) as HTMLInputElement;
    const go = h('button', { type: 'button', class: 'mini-btn mini-btn--primary', 'data-testid': 'arena-code-go' }, ['Challenge']) as HTMLButtonElement;
    const submit = () => {
      const code = input.value.trim().toLowerCase();
      if (!/^[0-9a-f]{8}$/.test(code)) {
        this.challengeMsg('A challenge code is 8 letters and numbers, like 3fa94c1e.');
        return;
      }
      if (code === online.myCode) {
        this.challengeMsg('That is your own code. Share it so friends can challenge you.');
        return;
      }
      void this.challenge(code, go);
    };
    go.addEventListener('click', submit);
    const add = h('button', { type: 'button', class: 'mini-btn', 'data-testid': 'arena-code-add' }, ['Add friend']) as HTMLButtonElement;
    add.addEventListener('click', () => {
      const code = input.value.trim().toLowerCase();
      if (!/^[0-9a-f]{8}$/.test(code)) {
        this.challengeMsg('A challenge code is 8 letters and numbers, like 3fa94c1e.');
        return;
      }
      if (code === online.myCode) {
        this.challengeMsg('That is your own code. Share it so friends can add you.');
        return;
      }
      void this.addFriend(code, add);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') submit();
    });
    const mine = online.myCode;
    const myRow: El[] = [];
    if (mine) {
      const copy = h('button', { type: 'button', class: 'mini-btn', 'data-testid': 'arena-code-copy' }, ['Copy']) as HTMLButtonElement;
      copy.addEventListener('click', () => {
        void navigator.clipboard?.writeText(mine).then(
          () => this.challengeMsg('Code copied. Send it to a friend.'),
          () => this.challengeMsg(`Your code is ${mine}.`),
        );
      });
      myRow.push(h('div', { class: 'arena-code__mine' }, [h('span', {}, ['Your code']), h('strong', { 'data-testid': 'arena-my-code' }, [mine]), copy]));
    }
    return [
      h('h3', { class: 'arena-h' }, ['Challenges']),
      h('div', { class: 'arena-code', 'data-testid': 'arena-challenges' }, [
        h('p', { class: 'setting-hint' }, [
          mine
            ? 'Fight a friend\'s posted team, or tap Challenge on anyone in the season board. Challenges are practice: no rating, no tokens, and they don\'t use a daily fight.'
            : 'Fight a friend\'s posted team by their code, or tap Challenge on anyone in the season board. Challenges are practice: no rating, no tokens, and they don\'t use a daily fight. Sign in to get your own code.',
        ]),
        ...myRow,
        h('div', { class: 'arena-code__row' }, [input, go, add]),
        h('p', { class: 'arena-code__msg', 'data-testid': 'arena-challenge-msg', role: 'status' }, ['']),
        h('h4', { class: 'arena-friends__title' }, [`Friends${this.controller.main.state.arena.friends.length ? ` (${this.controller.main.state.arena.friends.length})` : ''}`]),
        ...this.friendsList(),
      ]),
    ];
  }

  /** The last fights, newest first. */
  private historySection(): El[] {
    const list = this.controller.main.state.arena.history;
    if (!list.length) return [];
    const now = Date.now();
    const rows = list.slice(0, 10).map((e, i) =>
      h('li', { class: `arena-history__row arena-history__row--${e.won ? 'win' : 'loss'}`, 'data-testid': `arena-history-${i}` }, [
        h('span', { class: 'arena-history__result' }, [e.won ? 'Win' : 'Loss']),
        h('span', { class: 'arena-history__foe' }, [
          h('strong', {}, [e.opponent]),
          h('span', {}, [
            [
              e.kind === 'challenge' ? 'Challenge' : e.difficulty ? DIFFICULTY_LABEL[e.difficulty] : 'Ranked',
              e.player ? 'Player' : '',
              getCharacter(e.guardian)?.name ?? '',
              `rating ${e.rating}`,
            ]
              .filter(Boolean)
              .join(' · '),
          ]),
        ]),
        h('span', { class: 'arena-history__delta' }, [e.kind === 'challenge' ? 'practice' : `${e.delta >= 0 ? '+' : ''}${e.delta}`]),
        h('span', { class: 'arena-history__when' }, [ago(now - e.at)]),
        ...this.historyActions(e.foeId, e.opponent, i),
      ]),
    );
    const wins = list.filter((e) => e.won).length;
    return [
      h('h3', { class: 'arena-h' }, ['Match history']),
      h('p', { class: 'setting-hint' }, [`Last ${count(list.length, 'fight')}: ${wins} won, ${list.length - wins} lost.`]),
      h('ol', { class: 'arena-history', 'data-testid': 'arena-history' }, rows),
    ];
  }

  /** Rematch (a practice challenge) and Add friend, for fights against a real player's team. */
  private historyActions(foeId: string | undefined, name: string, i: number): El[] {
    const online = this.controller.arenaOnline;
    if (!foeId || !online || online.missing) return [];
    const buttons: El[] = [this.challengeBtn(foeId, name, `arena-rematch-${i}`)];
    setText(buttons[0]!, 'Rematch');
    if (!this.controller.main.isArenaFriend(foeId)) {
      const add = h('button', { type: 'button', class: 'mini-btn', 'data-testid': `arena-history-add-${i}` }, ['Add friend']) as HTMLButtonElement;
      add.addEventListener('click', () => void this.addFriend(foeId, add));
      buttons.push(add);
    }
    return [h('span', { class: 'arena-history__actions' }, buttons)];
  }

  /** The league badge: painted when its art is listed (ui/arena/league-<id>.webp), drawn in CSS until then. */
  private leagueBadge(id: string, name: string): El {
    const el = h('div', { class: 'arena-league__badge', 'aria-hidden': 'true', 'data-testid': 'arena-league-badge' });
    fillArtSlot(el, 'arena', `league-${id}`, `<span>${name.charAt(0)}</span>`);
    return el;
  }

  private teamCard(f: ArenaFighter, slot: number): El {
    const kit = kitOf(f);
    const card = h('button', { type: 'button', class: `arena-card arena-card--${kit.role}`, 'data-testid': `arena-team-${slot}` }, [
      fighterArt(f, 'arena-card__art'),
      h('span', { class: 'arena-card__role' }, [ROLE_LABEL[kit.role]]),
      stars(f.stars),
      h('span', { class: 'arena-card__name' }, [displayName(f)]),
    ]);
    card.addEventListener('click', () => {
      this.controller.audio.play('ui');
      if (f.kind === 'guardian') this.openKit(f, null);
      else this.openPicker(slot - 1);
    });
    return card;
  }

  private bestWinCard(): El[] {
    const best = this.controller.main.state.arena.bestWin;
    if (!best) return [];
    const watch = h('button', { type: 'button', class: 'buy-btn buy-btn--ready', 'data-testid': 'arena-watch-best' }, ['Watch']);
    watch.addEventListener('click', () => this.watchBest());
    return [
      h('div', { class: 'arena-best', 'data-testid': 'arena-best' }, [
        h('div', { class: 'arena-best__text' }, [h('strong', {}, ['Best win']), h('span', {}, [`vs ${best.opponent} · rating ${best.rating}`])]),
        watch,
      ]),
    ];
  }

  private watchBest(): void {
    const best = this.controller.main.state.arena.bestWin;
    if (!best) return;
    this.replay = { r: new ArenaReplay(best.player, best.enemy, best.seed, best.bot, best.inputs), acc: 0, last: performance.now(), done: false };
    this.controller.audio.play('ui');
    this.buildBattle(this.replay.r.battle, best.enemy.name, best.seed, true);
  }

  /** Every synergy, lit when the team has it, so players can see what to build toward. */
  private synergyList(team: ArenaTeam): El {
    const on = new Set(teamSynergies(team).map((x) => x.id));
    return h(
      'div',
      { class: 'arena-synergies', 'data-testid': 'arena-synergies' },
      SYNERGIES.map((x) => h('div', { class: `arena-syn${on.has(x.id) ? ' is-on' : ''}`, 'data-testid': `arena-syn-${x.id}` }, [h('strong', {}, [x.name]), h('span', {}, [x.text])])),
    );
  }

  private offerCard(o: BotOpponent, left: number): El {
    const t = ARENA.tokens;
    const reward = t.win + (o.difficulty === 'hard' ? t.hardBonus : o.difficulty === 'easy' ? -t.easyPenalty : 0);
    const fight = h('button', { type: 'button', class: 'buy-btn buy-btn--ready arena-offer__fight', 'data-testid': `arena-fight-${o.difficulty}` }, ['Fight']) as HTMLButtonElement;
    fight.disabled = left <= 0;
    fight.addEventListener('click', () => this.startFight(o.difficulty));
    return h('div', { class: `arena-offer arena-offer--${o.difficulty}`, 'data-testid': `arena-offer-${o.difficulty}` }, [
      h('div', { class: 'arena-offer__head' }, [
        h('span', { class: 'arena-offer__tag' }, [DIFFICULTY_LABEL[o.difficulty]]),
        ...(o.online ? [h('span', { class: 'arena-offer__player', 'data-testid': `arena-player-${o.difficulty}` }, ['Player'])] : []),
        h('strong', { class: 'arena-offer__name' }, [o.team.name]),
        h('span', { class: 'arena-offer__rating' }, [`Rating ${o.rating} · ${leagueOf(o.rating).name}`]),
      ]),
      h(
        'div',
        { class: 'arena-offer__team' },
        o.team.fighters.map((f) => h('span', { class: 'arena-mini' }, [fighterArt(f, 'arena-mini__art'), stars(f.stars)])),
      ),
      ...(teamSynergies(o.team).length ? [h('p', { class: 'arena-offer__syn' }, [teamSynergies(o.team).map((x) => x.name).join(' · ')])] : []),
      h('div', { class: 'arena-offer__foot' }, [h('span', { class: 'arena-offer__reward' }, [`Win: +${reward} tokens`]), fight]),
    ]);
  }

  private shop(): El {
    const main = this.controller.main;
    return h(
      'div',
      { class: 'arena-shop', 'data-testid': 'arena-shop' },
      ARENA_SHOP.map((item) => {
        const left = item.daily - main.arenaBought(item.id);
        const owned = !!item.once && !!item.reward.id && (!!main.state.cosmetics.exclusive?.includes(item.reward.id) || main.state.titles.includes(item.reward.id));
        const buy = h('button', { type: 'button', class: 'buy-btn buy-btn--ready arena-shop__buy', 'data-testid': `arena-buy-${item.id}` }, [owned ? 'Owned' : `${item.cost} tokens`]) as HTMLButtonElement;
        buy.disabled = owned || left <= 0 || main.state.arena.tokens < item.cost;
        buy.addEventListener('click', () => {
          const ok = this.controller.main.buyArena(item.id);
          this.controller.audio.play(ok ? 'upgrade' : 'denied');
          if (ok) this.showHall();
        });
        const art = h('span', { class: 'arena-shop__art', 'aria-hidden': 'true' });
        const src = shopArt(item);
        if (src) art.append(h('img', { src, alt: '', loading: 'lazy', draggable: 'false' }));
        return h('div', { class: 'arena-shop__item' }, [
          art,
          h('div', { class: 'arena-shop__text' }, [h('strong', {}, [item.name]), h('span', {}, [item.text]), h('span', { class: 'arena-shop__left' }, [owned ? (item.reward.kind === 'title' ? 'Yours: pick it from your profile' : 'Yours: wear it from Equipment') : item.once ? 'One of a kind' : left > 0 ? `${left} left today` : 'Sold out today'])]),
          buy,
        ]);
      }),
    );
  }

  // ---------------------------------------------------------------- sheets

  private closeSheet(): void {
    this.sheet.hidden = true;
    this.sheet.replaceChildren();
  }

  private kitBlock(kit: ArenaKit): El {
    return h('div', { class: 'arena-kit' }, [
      h('p', { class: 'arena-kit__stats' }, [`${ROLE_LABEL[kit.role]} · ${Math.round(kit.hp)} health · ${Math.round(kit.atk)} attack · attacks every ${kit.speed.toFixed(1)}s`]),
      h('p', {}, [h('strong', {}, [`${kit.passive.name}. `]), kit.passive.text]),
      h('p', {}, [h('strong', { class: 'arena-kit__ult' }, [`Ultimate: ${kit.ult.name}. `]), kit.ult.text]),
    ]);
  }

  private openKit(f: ArenaFighter, action: El | null): void {
    const kit = kitOf(f);
    const close = h('button', { type: 'button', class: 'text-btn', 'data-testid': 'arena-sheet-close' }, ['Close']);
    close.addEventListener('click', () => this.closeSheet());
    this.sheet.replaceChildren(
      h('div', { class: 'arena-sheet__card' }, [
        h('div', { class: 'arena-sheet__head' }, [fighterArt(f, 'arena-sheet__art'), h('div', {}, [h('h3', {}, [displayName(f)]), stars(f.stars)])]),
        this.kitBlock(kit),
        f.kind === 'companion' ? h('p', { class: 'setting-hint' }, ['Awakened forms hit 25% harder with their ultimate; Transcendent forms 50%, and start with energy.']) : h('p', { class: 'setting-hint' }, ["Every Guardian has an Arena kit of its own. Switch Guardians on the Guardians page to try another."]),
        h('div', { class: 'dialog-actions' }, [...(action ? [action] : []), close]),
      ]),
    );
    this.sheet.hidden = false;
  }

  /** Picks the companion for one of the three slots from those recruited. */
  private openPicker(slot: number): void {
    const main = this.controller.main;
    const s = main.state;
    const current = main.arenaCompanions();
    const list = h('div', { class: 'arena-pick-list' });
    for (const def of COMPANIONS) {
      const level = s.companions[def.id] ?? 0;
      if (level <= 0) continue;
      const evolution = main.evolutionOf(def.id);
      const team = main.arenaTeam().fighters.find((f) => f.id === def.id);
      const f: ArenaFighter = team ?? { kind: 'companion', id: def.id, stars: 0, evolution };
      const kit = COMPANION_KITS[def.id]!;
      const inTeam = current.includes(def.id);
      const row = h('button', { type: 'button', class: `arena-pick${inTeam ? ' arena-pick--in' : ''}`, 'data-testid': `arena-pick-${def.id}` }, [
        fighterArt(f, 'arena-pick__art'),
        h('span', { class: 'arena-pick__text' }, [
          h('strong', {}, [displayName(f)]),
          h('span', {}, [`${ROLE_LABEL[kit.role]} · ${kit.ult.name}`]),
          h('span', { class: 'arena-pick__ult' }, [kit.ult.text]),
        ]),
        h('span', { class: 'arena-pick__state' }, [inTeam ? (current[slot] === def.id ? 'Here' : 'In team') : 'Pick']),
      ]);
      row.addEventListener('click', () => {
        const next = [...current];
        const at = next.indexOf(def.id);
        if (at >= 0) [next[at], next[slot]] = [next[slot]!, next[at]!];
        else next[slot] = def.id;
        if (main.setArenaTeam(next)) {
          this.controller.audio.play('ui');
          this.closeSheet();
          this.showHall();
        }
      });
      list.append(row);
    }
    const close = h('button', { type: 'button', class: 'text-btn' }, ['Close']);
    close.addEventListener('click', () => this.closeSheet());
    const slotFighter = main.arenaTeam().fighters[slot + 1];
    const details = h('button', { type: 'button', class: 'text-btn' }, ['Details']);
    details.addEventListener('click', () => slotFighter && this.openKit(slotFighter, null));
    this.sheet.replaceChildren(
      h('div', { class: 'arena-sheet__card arena-sheet__card--tall' }, [
        h('h3', {}, [`Choose companion ${slot + 1}`]),
        h('p', { class: 'setting-hint' }, ['Picking one already in your team swaps their places.']),
        list,
        h('div', { class: 'dialog-actions' }, [details, close]),
      ]),
    );
    this.sheet.hidden = false;
  }

  private confirmForfeit(): void {
    const yes = h('button', { type: 'button', class: 'buy-btn', 'data-testid': 'arena-forfeit' }, ['Forfeit']);
    yes.addEventListener('click', () => {
      this.closeSheet();
      this.controller.leaveArena();
      this.showResult();
    });
    const no = h('button', { type: 'button', class: 'buy-btn buy-btn--ready' }, ['Keep fighting']);
    no.addEventListener('click', () => this.closeSheet());
    this.sheet.replaceChildren(
      h('div', { class: 'arena-sheet__card' }, [h('h3', {}, ['Leave the fight?']), h('p', {}, [this.controller.arena?.challenge ? 'Leaving ends the challenge as a loss. It is practice, so your rating does not change.' : 'Leaving now counts as a loss.']), h('div', { class: 'dialog-actions' }, [yes, no])]),
    );
    this.sheet.hidden = false;
  }

  // ---------------------------------------------------------------- battle

  private startFight(difficulty: Difficulty): void {
    const battle = this.controller.startArena(difficulty);
    if (!battle) {
      this.controller.audio.play('denied');
      this.showHall();
      return;
    }
    this.controller.audio.play('bossAppear');
    this.showBattle();
  }

  private showBattle(): void {
    const arena = this.controller.arena;
    if (!arena) return;
    this.buildBattle(arena.battle, arena.offer.team.name, arena.offer.seed, false);
  }

  /** The current battle on screen: a replay being watched, or the live fight. */
  private get battle(): ArenaBattle | null {
    return this.replay?.r.battle ?? this.controller.arena?.battle ?? null;
  }

  private buildBattle(battle: ArenaBattle, enemyName: string, realmSeed: number, replay: boolean): void {
    this.view = 'battle';
    this.hall.hidden = true;
    this.resultEl.hidden = true;
    this.battleEl.hidden = false;
    setText(this.title, replay ? `Replay · vs ${enemyName}` : `vs ${enemyName}`);
    this.cards.clear();
    const realm = REALMS[realmSeed % REALMS.length]!;
    // One of the painted battlefields (Sky Citadel, Ember Pit, Moonlit Grove Ring), picked by the fight's seed so a
    // replay shows the same one; a realm's backdrop if none is listed.
    const floors = ARENA_FLOORS.map((id) => paintedUrl('arena', id)).filter((u): u is string => !!u);
    const floor = floors.length ? floors[realmSeed % floors.length]! : null;
    this.battleEl.style.backgroundImage = floor
      ? `linear-gradient(180deg, rgba(10, 6, 18, 0.35), rgba(10, 6, 18, 0) 30%, rgba(10, 6, 18, 0.25)), url("${floor}")`
      : `linear-gradient(180deg, rgba(10, 6, 18, 0.55), rgba(10, 6, 18, 0.35) 40%, rgba(10, 6, 18, 0.75)), url("${realmBackdropUrl(realm.id)}")`;
    this.timerEl = h('span', { class: 'arena-timer', 'data-testid': 'arena-timer' });
    this.overtimeEl = h('span', { class: 'arena-overtime', hidden: '' }, ['Overtime']);
    this.banner = h('div', { class: 'arena-banner', 'aria-live': 'polite' });
    this.prompt = h('div', { class: 'arena-prompt', 'data-testid': 'arena-prompt' }, [
      h('strong', {}, ['Tap anywhere to charge!']),
      h('span', {}, [this.autoCast ? 'Auto-cast fires ultimates for you; switch it off to time them yourself' : 'Tap a glowing ally to unleash their ultimate']),
    ]);
    const auto = h('button', { type: 'button', class: 'arena-auto', 'data-testid': 'arena-auto', 'aria-pressed': String(this.autoCast) }, ['Auto-cast']);
    auto.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.autoCast = !this.autoCast;
      auto.setAttribute('aria-pressed', String(this.autoCast));
      try {
        localStorage.setItem('tap-guardians.arena-auto', this.autoCast ? '1' : '0');
      } catch {
        /* not remembered */
      }
      this.controller.audio.play('ui');
    });
    this.readySince.clear();
    this.fxLayer = h('div', { class: 'arena-fx', 'aria-hidden': 'true' });
    const sideName = (side: 0 | 1) => {
      const syn = battle.synergies[side];
      return h('span', { class: `arena-side__name arena-side__name--${side === 0 ? 'ally' : 'enemy'}` }, [
        side === 0 ? 'Your team' : enemyName,
        ...(syn.length ? [h('span', { class: 'arena-side__syn' }, [SYNERGIES.filter((x) => syn.includes(x.id)).map((x) => x.name).join(' · ')])] : []),
      ]);
    };
    this.stage = new ArenaStage(battle, this.controller.settings.reducedEffects);
    const teamBar = (side: 0 | 1): [El, HTMLElement] => {
      const fill = h('span', { class: 'arena-hud__fill' });
      return [
        h('div', { class: `arena-hud__team arena-hud__team--${side === 0 ? 'ally' : 'enemy'}` }, [
          sideName(side),
          h('span', { class: 'arena-hud__bar' }, [fill]),
        ]),
        fill,
      ];
    };
    const [allyHud, allyFill] = teamBar(0);
    const [enemyHud, enemyFill] = teamBar(1);
    this.teamBars = [allyFill, enemyFill];
    const hud = h('div', { class: 'arena-hud' }, [allyHud, h('div', { class: 'arena-hud__clock' }, [this.timerEl, this.overtimeEl]), enemyHud]);
    this.stageSize = '';
    const figs = h('div', { class: 'arena-figs' }, battle.units.map((u) => this.unitCard(u)));
    const field = h('div', { class: 'arena-field arena-field--stage', 'data-testid': 'arena-field' }, [
      this.stage.canvas,
      figs,
      hud,
      auto,
      this.prompt,
      this.fxLayer,
      this.banner,
    ]);
    if (replay) {
      this.prompt.hidden = true;
      auto.hidden = true;
      field.classList.add('is-replay');
    }
    field.addEventListener('pointerdown', (e) => {
      if (this.replay || (e.target as HTMLElement).closest('.arena-unit--ally')) return;
      this.controller.arenaTap();
      this.spark(e.clientX, e.clientY);
    });
    this.battleEl.replaceChildren(field);
    this.offEvents?.();
    this.offEvents = replay ? null : this.controller.events.on('arenaEvents', ({ events }) => this.play(events)) ?? null;
    cancelAnimationFrame(this.raf);
    const frame = () => {
      this.render();
      if (this.view === 'battle') this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  private unitCard(u: ArenaUnit): El {
    const ally = u.side === 0;
    const hp = h('span', { class: 'arena-unit__hpfill' });
    const shield = h('span', { class: 'arena-unit__shield' });
    const hpText = h('span', { class: 'arena-unit__hptext' });
    const energy = h('span', { class: 'arena-unit__energyfill' });
    const status = h('span', { class: 'arena-unit__status' });
    const root = h('div', { class: `arena-unit arena-unit--${ally ? 'ally' : 'enemy'} arena-unit--${u.kit.role}`, 'data-testid': `arena-unit-${u.index}`, ...(ally ? { role: 'button', tabindex: '0', 'aria-label': `${u.name}: ${u.kit.ult.name}` } : {}) }, [
      h('span', { class: 'arena-unit__bars' }, [h('span', { class: 'arena-unit__hp' }, [hp, shield, hpText]), h('span', { class: 'arena-unit__energy' }, [energy])]),
      h('span', { class: 'arena-unit__frame' }, [status]),
      h('span', { class: 'arena-unit__name' }, [displayName(u.fighter)]),
    ]);
    if (ally) {
      const cast = (e: Event) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.replay) return;
        if (this.controller.arenaCast(u.index)) {
          this.controller.audio.play('ability');
        } else {
          // Not ready: still a tap that charges.
          this.controller.arenaTap();
        }
      };
      root.addEventListener('pointerdown', cast);
      root.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') cast(e);
      });
    }
    const refs: CardRefs = { root, hp, hpText, shield, energy, status, unit: u, lastHp: u.hp };
    this.cards.set(u.index, refs);
    return root;
  }

  /** Bars, timers and states, every animation frame. */
  private render(): void {
    const rp = this.replay;
    if (rp) {
      const now = performance.now();
      rp.acc = Math.min(rp.acc + (now - rp.last) / 1000, 0.5);
      rp.last = now;
      const events: ArenaEvent[] = [];
      while (rp.acc >= ARENA.stepSeconds && !rp.r.battle.over) {
        events.push(...rp.r.step());
        rp.acc -= ARENA.stepSeconds;
      }
      if (events.length) this.play(events);
      if (rp.r.battle.over && !rp.done) {
        rp.done = true;
        window.setTimeout(() => {
          if (this.replay === rp) this.showHall();
        }, 2600);
      }
    }
    const b = this.battle;
    if (!b) return;
    const arena = this.controller.arena;
    const left = Math.max(0, ARENA.fightSeconds - b.time);
    if (this.timerEl) setText(this.timerEl, `${Math.ceil(left)}s`);
    // The opening prompt fades once the player has tapped a few times (or after a few seconds).
    if (this.prompt) this.prompt.hidden = b.taps >= 6 || b.time > 6 || b.over;
    if (this.autoCast && !b.over && !rp) {
      for (const u of b.side(0)) {
        if (!b.canCast(u.index)) {
          this.readySince.delete(u.index);
          continue;
        }
        const since = this.readySince.get(u.index) ?? b.time;
        this.readySince.set(u.index, since);
        if (b.time - since >= 0.6 && this.controller.arenaCast(u.index)) this.readySince.delete(u.index);
      }
    }
    if (this.overtimeEl) this.overtimeEl.hidden = b.overtime <= 1;
    this.layoutStage(b);
    if (this.teamBars) {
      this.teamBars[0].style.width = `${b.health(0) * 100}%`;
      this.teamBars[1].style.width = `${b.health(1) * 100}%`;
    }
    for (const c of this.cards.values()) {
      const u = c.unit;
      c.hp.style.width = `${(Math.max(0, u.hp) / u.maxHp) * 100}%`;
      c.shield.style.width = `${Math.min(1, u.shield / u.maxHp) * 100}%`;
      setText(c.hpText, u.alive ? String(Math.ceil(u.hp)) : '');
      c.energy.style.width = `${(u.energy / ARENA.energyMax) * 100}%`;
      setClass(c.root, 'is-ready', u.side === 0 && b.canCast(u.index));
      setClass(c.root, 'is-enemy-ready', u.side === 1 && u.alive && u.energy >= ARENA.energyMax);
      setClass(c.root, 'is-dead', !u.alive);
      setClass(c.root, 'is-stunned', u.stun > 0);
      setClass(c.root, 'is-taunting', u.taunt > 0);
      setClass(c.root, 'is-burning', u.burns.length > 0);
      setClass(c.root, 'is-silenced', u.silence > 0);
    }
    if (!rp && arena?.recorded && b.over && this.view === 'battle') {
      // Let the last blow land before the result card.
      this.view = 'result';
      window.setTimeout(() => this.showResult(), 900);
    }
  }

  /** Sizes the painted battlefield to the field, places each fighter's bars over it, and draws a frame. */
  private layoutStage(b: ArenaBattle): void {
    const stage = this.stage;
    const field = this.fxLayer?.parentElement;
    if (!stage || !field) return;
    const w = field.clientWidth;
    const hgt = field.clientHeight;
    const size = `${w}x${hgt}`;
    if (size !== this.stageSize && w > 0 && hgt > 0) {
      this.stageSize = size;
      stage.resize(w, hgt);
      for (const [i, c] of this.cards) {
        const box = stage.box(i);
        if (!box) continue;
        c.root.style.left = `${box.x}px`;
        c.root.style.top = `${box.y - 18}px`;
        c.root.style.width = `${box.w}px`;
        c.root.style.height = `${box.h + 18}px`;
      }
    }
    stage.draw(b);
  }

  private center(index: number): { x: number; y: number } | null {
    const c = this.cards.get(index);
    const field = this.fxLayer?.parentElement;
    if (!c || !field) return null;
    const r = c.root.getBoundingClientRect();
    const f = field.getBoundingClientRect();
    return { x: r.left - f.left + r.width / 2, y: r.top - f.top + r.height * 0.42 };
  }

  private sound(name: 'hit' | 'crit' | 'death' | 'ability'): void {
    const now = performance.now();
    if (name === 'hit' && now - this.lastSound < 90) return;
    this.lastSound = now;
    this.controller.audio.play(name);
  }

  /** Animates one batch of fight events. */
  private play(events: ArenaEvent[]): void {
    if (this.view !== 'battle') return;
    for (const e of events) {
      switch (e.type) {
        case 'attack': {
          const from = this.cards.get(e.from);
          if (!from) break;
          this.stage?.attack(e.from, e.to, from.unit.attackKind === 'melee');
          if (from.unit.attackKind !== 'melee') this.stage?.shot(e.from, e.to, from.unit.attackKind === 'magic');
          break;
        }
        case 'hit':
          if (e.amount > 0) this.float(e.to, e.amount.toLocaleString('en-US'), e.crit ? 'crit' : e.source === 'burn' ? 'burn' : 'dmg');
          else if (e.source !== 'burn') this.float(e.to, 'Absorbed', 'shield');
          this.stage?.impact(e.from, e.to, e.crit, e.source);
          if (e.source !== 'burn') {
            this.stage?.hit(e.to, e.crit);
            this.sound(e.crit ? 'crit' : 'hit');
          }
          break;
        case 'heal':
          this.float(e.to, `+${e.amount.toLocaleString('en-US')}`, 'heal');
          this.stage?.heal(e.to);
          break;
        case 'shield':
          this.float(e.to, 'Shield', 'shield');
          this.stage?.shield(e.to);
          break;
        case 'stun':
          this.float(e.to, 'Stunned', 'status');
          this.stage?.stun(e.to, e.seconds);
          break;
        case 'taunt':
          this.float(e.from, 'Taunt!', 'status');
          this.stage?.taunt(e.from);
          break;
        case 'drain':
          this.float(e.to, `−${e.amount} energy`, 'status');
          this.stage?.drain(e.to);
          break;
        case 'survive':
          this.float(e.who, 'Unbroken!', 'heal');
          break;
        case 'revive':
          this.float(e.who, 'Raised!', 'heal');
          this.stage?.revive(e.who);
          break;
        case 'death':
          this.sound('death');
          this.stage?.death(e.who);
          break;
        case 'ult': {
          const u = this.cards.get(e.from)?.unit;
          if (!u) break;
          this.sound('ability');
          this.showBanner(`${u.name.split(/[ ,]/)[0]}: ${e.name}`, u.side);
          this.stage?.cast(e.from);
          this.stage?.ultimate(e.from);
          break;
        }
        case 'end':
          this.controller.audio.play(e.winner === 0 ? 'stageClear' : 'bossFail');
          this.showBanner(e.winner === 0 ? 'Victory!' : 'Defeat', e.winner === 0 ? 0 : 1);
          break;
      }
    }
  }

  private float(index: number, text: string, kind: 'dmg' | 'crit' | 'heal' | 'shield' | 'status' | 'burn'): void {
    const p = this.center(index);
    if (!p || !this.fxLayer) return;
    // Keep the layer light during big ultimates.
    if (this.fxLayer.childElementCount > 40) this.fxLayer.firstElementChild?.remove();
    const el = h('span', { class: `arena-float arena-float--${kind}` }, [text]);
    el.style.left = `${p.x + (Math.random() - 0.5) * 30}px`;
    el.style.top = `${p.y - 10}px`;
    this.fxLayer.append(el);
    const anim = el.animate(
      [
        { transform: 'translate(-50%, 0) scale(0.7)', opacity: 0 },
        { transform: 'translate(-50%, -14px) scale(1)', opacity: 1, offset: 0.2 },
        { transform: 'translate(-50%, -46px) scale(1)', opacity: 0 },
      ],
      { duration: kind === 'crit' ? 900 : 750, easing: 'ease-out' },
    );
    anim.onfinish = () => el.remove();
  }

  private spark(x: number, y: number): void {
    const field = this.fxLayer?.parentElement;
    if (!field || !this.fxLayer || this.controller.settings.reducedEffects) return;
    const f = field.getBoundingClientRect();
    const s = h('span', { class: 'arena-spark' });
    s.style.left = `${x - f.left}px`;
    s.style.top = `${y - f.top}px`;
    this.fxLayer.append(s);
    const anim = s.animate([{ transform: 'translate(-50%, -50%) scale(0.3)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1.6)', opacity: 0 }], { duration: 320 });
    anim.onfinish = () => s.remove();
  }

  private showBanner(text: string, side: 0 | 1): void {
    const b = this.banner;
    if (!b) return;
    b.className = `arena-banner arena-banner--${side === 0 ? 'ally' : 'enemy'}`;
    setText(b, text);
    b.getAnimations().forEach((a) => a.cancel());
    b.animate(
      [
        { opacity: 0, transform: 'translate(-50%, -50%) scale(0.8)' },
        { opacity: 1, transform: 'translate(-50%, -50%) scale(1.05)', offset: 0.15 },
        { opacity: 1, transform: 'translate(-50%, -50%) scale(1)', offset: 0.75 },
        { opacity: 0, transform: 'translate(-50%, -50%) scale(1)' },
      ],
      { duration: 1100, easing: 'ease-out' },
    );
  }

  private leaveBattle(): void {
    this.replay = null;
    this.stage = null;
    cancelAnimationFrame(this.raf);
    this.offEvents?.();
    this.offEvents = null;
    const a = this.controller.arena;
    if (a?.recorded) this.controller.arena = null;
  }

  // ---------------------------------------------------------------- result

  private showResult(): void {
    const arena = this.controller.arena;
    this.leaveBattle();
    this.view = 'result';
    this.battleEl.hidden = true;
    this.hall.hidden = true;
    this.resultEl.hidden = false;
    this.updateTokens();
    const s = this.controller.main.state.arena;
    const last = this.controller.lastArenaResult;
    const won = last?.won ?? arena?.battle.winner === 0;
    setText(this.title, won ? 'Victory' : 'Defeat');
    const again = h('button', { type: 'button', class: 'buy-btn buy-btn--ready', 'data-testid': 'arena-continue' }, ['Back to the Arena']);
    again.addEventListener('click', () => this.showHall());
    this.resultEl.replaceChildren(
      h('div', { class: `arena-result__card arena-result__card--${won ? 'win' : 'loss'}` }, [
        this.leagueBadge(leagueOf(s.rating).id, leagueOf(s.rating).name),
        h('h3', {}, [won ? 'Victory!' : 'Defeat']),
        h('p', { class: 'arena-result__delta', 'data-testid': 'arena-result-rating' }, [
          last?.challenge ? `Challenge against ${arena?.offer.team.name ?? 'a player'}: practice, rating stays ${s.rating}` : last ? `Rating ${last.ratingDelta >= 0 ? '+' : ''}${last.ratingDelta} → ${s.rating}` : `Rating ${s.rating}`,
        ]),
        h('p', { class: 'arena-result__tokens', 'data-testid': 'arena-result-tokens' }, [last && !last.challenge ? `+${last.tokens} Arena Tokens` : '']),
        h('p', { class: 'setting-hint' }, [`${leagueOf(s.rating).name} League · ${count(s.wins, 'win')}, ${count(s.losses, 'loss', 'losses')}${s.streak > 1 ? ` · ${s.streak} win streak` : ''}`]),
        again,
      ]),
    );
  }
}

/** The picture beside an Arena shop item. */
function shopArt(item: ArenaShopItem): string | null {
  const ui = `${import.meta.env.BASE_URL}assets/ui/`;
  const { kind, id, tier } = item.reward;
  if (kind === 'essence') return `${ui}hud/essence.webp`;
  if (kind === 'crystals') return `${ui}crystal.webp`;
  if (kind === 'key') return `${ui}shop/${tier === 3 ? 'golden' : 'silver'}-key.webp`;
  if (kind === 'title') return paintedUrl('journal/titles', id ?? '') ?? null;
  return paintedUrl('cosmetics', id ?? '') ?? paintedCosmeticPreviewUrl(id ?? '');
}

const count = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;

/** "5m ago", "3h ago", "2d ago". */
function ago(ms: number): string {
  const m = Math.max(0, Math.floor(ms / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const hrs = Math.floor(m / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
