import { cleanName, type BoardEntry, type BoardOrder, type Leaderboard } from '../../cloud/Leaderboard';
import { CloudError } from '../../cloud/supabase';
import type { GameController } from '../../game/GameController';
import { h, setText, type El } from '../dom';

/**
 * The Leaderboard page: best stage or most Rebirths among everyone who joined. Reading needs no
 * account; joining needs a signed-in player and a public name.
 */
export class LeaderboardPanel {
  readonly el: El;
  private readonly controller: GameController;
  private readonly board: Leaderboard | null;
  private readonly openSettings: () => void;
  private order: BoardOrder = 'stage';
  private readonly tabs: El;
  private readonly list: El;
  private readonly status: El;
  private readonly joinBox: El;
  private readonly nameInput: HTMLInputElement;
  private readonly nameBtn: HTMLButtonElement;
  private readonly nameNote: El;
  private readonly signInBtn: HTMLButtonElement;
  private readonly youLine: El;
  private loading = 0;

  constructor(controller: GameController, openSettings: () => void) {
    this.controller = controller;
    this.board = controller.leaderboard;
    this.openSettings = openSettings;

    this.tabs = h('div', { class: 'segmented segmented--sm board-tabs', role: 'radiogroup', 'aria-label': 'Rank by' }, [
      h('button', { type: 'button', role: 'radio', 'data-order': 'stage', 'data-testid': 'board-tab-stage' }, ['Best stage']),
      h('button', { type: 'button', role: 'radio', 'data-order': 'rebirths', 'data-testid': 'board-tab-rebirths' }, ['Rebirths']),
    ]);
    this.youLine = h('p', { class: 'board-you', 'data-testid': 'board-you' });
    this.status = h('p', { class: 'setting-hint board-status', 'aria-live': 'polite' });
    this.list = h('ol', { class: 'board-list', 'data-testid': 'board-list' });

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

    this.el = h('div', { class: 'board' }, [this.tabs, this.youLine, this.joinBox, this.status, this.list]);

    this.tabs.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-order]');
      if (!btn) return;
      this.order = btn.dataset.order as BoardOrder;
      this.controller.audio.play('ui');
      void this.update();
    });
    this.nameBtn.addEventListener('click', () => void this.join());
    this.nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') void this.join();
    });
    this.signInBtn.addEventListener('click', () => this.openSettings());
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

  private row(e: BoardEntry, rank: number, mine: boolean): El {
    const value = this.order === 'stage' ? `Stage ${e.bestStage}` : `${e.rebirths} Rebirth${e.rebirths === 1 ? '' : 's'}`;
    const sub = this.order === 'stage' ? `${e.rebirths} Rebirth${e.rebirths === 1 ? '' : 's'}` : `Best stage ${e.bestStage}`;
    return h('li', { class: `board-row${mine ? ' board-row--me' : ''}${rank <= 3 ? ` board-row--top${rank}` : ''}`, 'data-testid': 'board-row' }, [
      h('span', { class: 'board-rank' }, [`#${rank}`]),
      h('span', { class: 'board-name' }, [e.name, ...(mine ? [h('span', { class: 'board-tag' }, ['you'])] : [])]),
      h('span', { class: 'board-value' }, [value, h('small', {}, [sub])]),
    ]);
  }

  async update(): Promise<void> {
    this.renderTabs();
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
    try {
      const [top, standing] = await Promise.all([board.top(this.order), board.signedIn ? board.standing(this.order) : Promise.resolve({ me: null, rank: null })]);
      if (ticket !== this.loading) return;
      const myId = board.client.session?.userId ?? null;
      this.list.replaceChildren(...top.map((e, i) => this.row(e, i + 1, e.userId === myId)));
      setText(this.status, top.length ? '' : 'Nobody is on the board yet. Be the first!');
      this.renderJoin(standing.me !== null);
      if (standing.me && standing.rank) {
        setText(this.youLine, `You are #${standing.rank} as ${standing.me.name}.`);
      } else setText(this.youLine, '');
    } catch (err) {
      if (ticket !== this.loading) return;
      setText(this.status, err instanceof CloudError ? err.message : 'Could not load the leaderboard.');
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
      await board.setName(this.nameInput.value, st.highestStage, st.rebirths);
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
