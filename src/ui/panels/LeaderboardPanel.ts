import { cleanName, type BoardEntry, type BoardOrder, type Leaderboard } from '../../cloud/Leaderboard';
import { CloudError } from '../../cloud/supabase';
import type { GameController } from '../../game/GameController';
import { BALANCE } from '../../config/balance';
import { secondsUntilReset } from '../../content/quests';
import { formatDuration } from '../../core/format';
import { h, setText, type El } from '../dom';
import { artOrSvg, loadPaintedArt, onPaintedArtReady } from '../paintedArt';
import { rankMedalSvg } from '../paintedIcons';
import { moderationControls } from '../moderationUi';

/** The two standings plus the weekly Mythic Tower race. */
export type BoardTab = BoardOrder | 'race';

/**
 * The Leaderboard page: best stage or most Rebirths among everyone who joined. Reading needs no
 * account; joining needs a signed-in player and a public name.
 */
export class LeaderboardPanel {
  readonly el: El;
  private readonly controller: GameController;
  private readonly board: Leaderboard | null;
  private readonly openSettings: () => void;
  private order: BoardTab = 'stage';
  private readonly tabs: El;
  private readonly list: El;
  private readonly status: El;
  private readonly joinBox: El;
  private readonly nameInput: HTMLInputElement;
  private readonly nameBtn: HTMLButtonElement;
  private readonly nameNote: El;
  private readonly signInBtn: HTMLButtonElement;
  private readonly youLine: El;
  private readonly podium: El;
  private readonly youRow: El;
  private readonly podiumActions: El;
  private loading = 0;

  constructor(controller: GameController, openSettings: () => void) {
    this.controller = controller;
    this.board = controller.leaderboard;
    this.openSettings = openSettings;

    this.tabs = h('div', { class: 'segmented segmented--sm board-tabs', role: 'radiogroup', 'aria-label': 'Rank by' }, [
      h('button', { type: 'button', role: 'radio', 'data-order': 'stage', 'data-testid': 'board-tab-stage' }, ['Best stage']),
      h('button', { type: 'button', role: 'radio', 'data-order': 'rebirths', 'data-testid': 'board-tab-rebirths' }, ['Rebirths']),
      h('button', { type: 'button', role: 'radio', 'data-order': 'race', 'data-testid': 'board-tab-race' }, ['Tower race']),
    ]);
    this.youLine = h('p', { class: 'board-you', 'data-testid': 'board-you' });
    this.status = h('p', { class: 'setting-hint board-status', 'aria-live': 'polite' });
    this.list = h('ol', { class: 'board-list', 'data-testid': 'board-list' });
    this.podium = h('div', { class: 'board-podium', 'data-testid': 'board-podium', hidden: '' });
    this.podiumActions = h('ol', { class: 'board-list board-podium-actions' });
    this.youRow = h('ol', { class: 'board-list board-you-row', 'data-testid': 'board-you-row', hidden: '' });

    this.nameInput = h('input', {
      type: 'text',
      class: 'cloud-email',
      maxlength: '16',
      placeholder: 'Your leaderboard name',
      autocomplete: 'nickname',
      'aria-label': 'Leaderboard name',
      'data-testid': 'board-name',
    });
    this.nameBtn = h('button', { class: 'buy-btn buy-btn--ready cloud-btn', type: 'button', 'data-testid': 'board-join' }, ['Join the leaderboard']);
    this.nameNote = h('p', { class: 'setting-hint', 'aria-live': 'polite' });
    this.signInBtn = h('button', { class: 'buy-btn buy-btn--ready cloud-btn', type: 'button', 'data-testid': 'board-sign-in' }, ['Sign in to join']);
    this.joinBox = h('section', { class: 'cloud-section board-join' });

    this.el = h('div', { class: 'board' }, [this.tabs, this.youLine, this.joinBox, this.status, this.podium, this.podiumActions, this.list, this.youRow]);

    this.tabs.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-order]');
      if (!btn) return;
      this.order = btn.dataset.order as BoardTab;
      this.controller.audio.play('ui');
      void this.update();
    });
    this.nameBtn.addEventListener('click', () => void this.join());
    this.nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') void this.join();
    });
    this.signInBtn.addEventListener('click', () => this.openSettings());

    void loadPaintedArt();
    onPaintedArtReady(() => void this.update());
  }

  private rankLabel(rank: number): El {
    const label = h('span', { class: 'board-rank-num' }, [`#${rank}`]);
    if (rank > 3) return h('span', { class: 'board-rank' }, [label]);
    const medal = artOrSvg('ranks', String(rank), rankMedalSvg(rank), 'board-medal');
    return h('span', { class: 'board-rank board-rank--medal' }, [medal, label]);
  }

  /** Opens on one tab (the next update() draws it). */
  showTab(tab: BoardTab): void {
    this.order = tab;
  }

  /** Short text for the menu tile. */
  headline(): string {
    if (!this.board) return 'Needs online accounts';
    return this.board.signedIn ? 'See where you rank' : 'Sign in to compete';
  }

  private renderTabs(): void {
    for (const btn of this.tabs.querySelectorAll<HTMLButtonElement>('button')) {
      btn.setAttribute('aria-checked', String(btn.dataset.order === this.order));
    }
  }

  /** One board row, plus (for other players, when online) the Report / Hide panel that follows it. */
  private rows(e: BoardEntry, rank: number, mine: boolean): El[] {
    const mod = this.controller.moderation;
    if (mine || !mod) return [this.row(e, rank, mine)];
    const shown = { ...e, name: mod.displayName(e.userId, e.name) };
    const controls = moderationControls(mod, { kind: 'player', id: e.userId, name: shown.name }, () => void this.update());
    const row = this.row(shown, rank, false);
    row.classList.add('board-row--moderated');
    row.append(controls.button);
    return [row, controls.panel];
  }

  /** Second, first and third place side by side, first in the middle and tallest. */
  private renderPodium(top: BoardEntry[], myId: string | null): void {
    this.podium.hidden = top.length === 0;
    const mod = this.controller.moderation;
    const steps = top.map((e, i) => {
      const rank = i + 1;
      const mine = e.userId === myId;
      const name = mod && !mine ? mod.displayName(e.userId, e.name) : e.name;
      const value = this.order === 'stage' ? `Stage ${e.bestStage}` : `${e.rebirths} Rebirth${e.rebirths === 1 ? '' : 's'}`;
      const step = h('div', { class: `podium-step podium-step--${rank}${mine ? ' podium-step--me' : ''}`, 'data-testid': 'podium-step' }, [
        this.rankLabel(rank),
        h('span', { class: 'podium-name' }, [name]),
        h('span', { class: 'podium-value' }, [value]),
      ]);
      if (mod && !mine) {
        const controls = moderationControls(mod, { kind: 'player', id: e.userId, name }, () => void this.update());
        step.append(controls.button);
        return { step, panel: controls.panel as El | null };
      }
      return { step, panel: null };
    });
    const order = [steps[1], steps[0], steps[2]].filter((s): s is NonNullable<typeof s> => !!s);
    this.podium.replaceChildren(...order.map((s) => s.step));
    // A podium player's Report / Hide panel opens just under the podium.
    this.podiumActions.replaceChildren(...steps.map((s) => s.panel).filter((p): p is El => !!p));
  }

  private row(e: BoardEntry, rank: number, mine: boolean): El {
    const value = this.order === 'stage' ? `Stage ${e.bestStage}` : `${e.rebirths} Rebirth${e.rebirths === 1 ? '' : 's'}`;
    const sub = this.order === 'stage' ? `${e.rebirths} Rebirth${e.rebirths === 1 ? '' : 's'}` : `Best stage ${e.bestStage}`;
    return h('li', { class: `board-row${mine ? ' board-row--me' : ''}${rank <= 3 ? ` board-row--top${rank}` : ''}`, 'data-testid': 'board-row' }, [
      this.rankLabel(rank),
      h('span', { class: 'board-name' }, [e.name, ...(mine ? [h('span', { class: 'board-tag' }, ['you'])] : [])]),
      h('span', { class: 'board-value' }, [value, h('small', {}, [sub])]),
    ]);
  }

  async update(): Promise<void> {
    this.renderTabs();
    if (this.order !== 'race') this.el.querySelectorAll('.board-rules').forEach((n) => n.remove());
    const board = this.board;
    if (!board) {
      this.joinBox.hidden = true;
      setText(this.youLine, '');
      setText(this.status, 'The leaderboard needs online accounts, which this version of the game does not have.');
      this.list.replaceChildren();
      return;
    }
    const ticket = ++this.loading;
    setText(this.status, 'Loading…');
    if (this.order === 'race') {
      this.podium.hidden = true;
      this.podiumActions.replaceChildren();
      this.youRow.hidden = true;
      await this.updateRace(ticket);
      return;
    }
    const order = this.order;
    try {
      const [top, standing] = await Promise.all([board.top(order), board.signedIn ? board.standing(order) : Promise.resolve({ me: null, rank: null })]);
      if (ticket !== this.loading) return;
      const myId = board.client.session?.userId ?? null;
      // The top three stand on a podium; everyone else is a row.
      this.renderPodium(top.slice(0, 3), myId);
      this.list.replaceChildren(...top.slice(3).flatMap((e, i) => this.rows(e, i + 4, e.userId === myId)));
      setText(this.status, top.length ? '' : 'Nobody is on the board yet. Be the first!');
      this.renderJoin(standing.me !== null);
      if (standing.me && standing.rank) {
        setText(this.youLine, `You are #${standing.rank} as ${standing.me.name}.`);
      } else setText(this.youLine, '');
      // Your own row stays pinned at the bottom while you scroll, unless you are on the podium.
      const pin = standing.me && standing.rank && standing.rank > 3 ? standing.me : null;
      this.youRow.hidden = !pin;
      this.youRow.replaceChildren(...(pin ? [this.row(pin, standing.rank!, true)] : []));
    } catch (err) {
      if (ticket !== this.loading) return;
      setText(this.status, err instanceof CloudError ? err.message : 'Could not load the leaderboard.');
    }
  }

  private async updateRace(ticket: number): Promise<void> {
    const community = this.controller.community;
    const board = this.board!;
    const race = BALANCE.community.towerRace;
    const prizes = race.prizes.map((p, i) => `#${i + 1}: ${p}`).join(', ');
    const rules = h('p', { class: 'setting-hint board-rules', 'data-testid': 'race-rules' }, [
      `Climb the Mythic Tower starting from floor 1: your highest floor this week counts (ties go to whoever got there first). Ends in ${formatDuration(Math.ceil(secondsUntilReset('weekly', Date.now())))}. Prizes in Realm Crystals: ${prizes}, and every racer gets ${race.racerCrystals} crystal and a key, paid next time you play after the week ends.`,
    ]);
    try {
      if (!community) throw new Error('no community');
      const [data, joined] = await Promise.all([community.raceBoard(), board.signedIn ? board.mine().then((m) => m !== null) : Promise.resolve(false)]);
      if (ticket !== this.loading) return;
      const rows = data.top.map((e) =>
        h('li', { class: `board-row${e.you ? ' board-row--me' : ''}${e.rank <= 3 ? ` board-row--top${e.rank}` : ''}`, 'data-testid': 'board-row' }, [
          this.rankLabel(e.rank),
          h('span', { class: 'board-name' }, [e.name, ...(e.you ? [h('span', { class: 'board-tag' }, ['you'])] : [])]),
          h('span', { class: 'board-value' }, [`Floor ${e.floor}`, h('small', {}, [e.rank <= race.prizes.length ? `${race.prizes[e.rank - 1]} crystals` : ''])]),
        ]),
      );
      this.list.replaceChildren(...rows);
      this.renderJoin(joined);
      if (data.me) setText(this.youLine, `You are #${data.me.rank} of ${data.racers} with floor ${data.me.floor}.`);
      else setText(this.youLine, board.signedIn ? 'You have not raced this week yet.' : '');
      setText(this.status, data.top.length ? '' : 'Nobody has climbed this week yet. Be the first!');
      this.list.before(rules);
      this.el.querySelectorAll('.board-rules').forEach((n) => n !== rules && n.remove());
    } catch {
      if (ticket !== this.loading) return;
      setText(this.status, 'Could not load the Tower race.');
    }
  }

  private renderJoin(joined: boolean): void {
    const board = this.board!;
    if (!board.signedIn) {
      this.joinBox.hidden = false;
      this.joinBox.replaceChildren(
        h('p', { class: 'setting-hint' }, ['Sign in with Google (Settings, Account & cloud save) to put your Guardian on the board.']),
        this.signInBtn,
      );
      return;
    }
    if (joined) {
      this.joinBox.hidden = true;
      return;
    }
    this.joinBox.hidden = false;
    this.joinBox.replaceChildren(
      h('p', { class: 'setting-hint' }, ['Pick a public name to show on the board. Your email is never shown.']),
      this.nameInput,
      this.nameBtn,
      this.nameNote,
    );
  }

  private async join(): Promise<void> {
    const board = this.board;
    if (!board) return;
    if (!cleanName(this.nameInput.value)) {
      setText(this.nameNote, 'Use 3 to 16 letters, numbers, spaces, dots, dashes or underscores.');
      return;
    }
    this.nameBtn.disabled = true;
    setText(this.nameNote, 'Saving…');
    try {
      const st = this.controller.sim.state;
      await board.setName(this.nameInput.value, st.highestStage, st.rebirths + st.pastRebirths);
      setText(this.nameNote, '');
      this.controller.audio.play('discovery');
      await this.update();
    } catch (err) {
      setText(this.nameNote, err instanceof CloudError ? err.message : 'Could not save your name.');
    } finally {
      this.nameBtn.disabled = false;
    }
  }
}
