import { BALANCE } from '../../config/balance';
import { CHEST_TIERS } from '../../content/chests';
import { secondsUntilReset } from '../../content/quests';
import { cleanGuildName, GUILD_MAX_MEMBERS, type GuildSummary, type MyGuild } from '../../cloud/Community';
import { CloudError } from '../../cloud/supabase';
import { formatDuration } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setText, type El } from '../dom';

const pct = (hits: number, hp: number) => Math.min(100, Math.floor((hits / Math.max(1, hp)) * 100));

/**
 * Guilds: create one, browse open guilds or join with a code, and beat a weekly guild boss together.
 * Every monster a member defeats is a hit on the boss (bosses count 10); when its health runs out,
 * every member can claim a reward once that week.
 */
export class GuildPanel {
  readonly el: El;
  private readonly controller: GameController;
  private readonly openSettings: () => void;
  private readonly openLeaderboard: () => void;
  private readonly body: El;
  private readonly status: El;
  private loading = 0;
  private leaveArmed = false;

  constructor(controller: GameController, openSettings: () => void, openLeaderboard: () => void) {
    this.controller = controller;
    this.openSettings = openSettings;
    this.openLeaderboard = openLeaderboard;
    this.status = h('p', { class: 'setting-hint board-status', 'aria-live': 'polite', 'data-testid': 'guild-status' });
    this.body = h('div', { class: 'guild-body' });
    this.el = h('div', { class: 'board guild', 'data-testid': 'guild-panel' }, [this.status, this.body]);
  }

  /** Short text for the menu tile. */
  headline(): string {
    const c = this.controller.community;
    if (!c) return 'Needs online accounts';
    if (!c.signedIn) return 'Sign in to join';
    return c.inGuild ? 'Weekly guild boss' : 'Find a guild';
  }

  private rewardText(): string {
    const g = BALANCE.community.guildBoss;
    const key = CHEST_TIERS[g.keyMinTier]?.keyName ?? 'key';
    return `${g.crystals} Realm Crystals and a ${key} (or better)`;
  }

  private setBusy(text: string): void {
    setText(this.status, text);
  }

  async update(): Promise<void> {
    const c = this.controller.community;
    const ticket = ++this.loading;
    this.leaveArmed = false;
    if (!c) {
      this.body.replaceChildren();
      setText(this.status, 'Guilds need online accounts, which this version of the game does not have.');
      return;
    }
    if (!c.signedIn) {
      const btn = h('button', { class: 'buy-btn buy-btn--ready cloud-btn', type: 'button', 'data-testid': 'guild-sign-in' }, ['Sign in with Google']);
      btn.addEventListener('click', () => this.openSettings());
      setText(this.status, '');
      this.body.replaceChildren(
        h('section', { class: 'cloud-section' }, [
          h('p', { class: 'setting-hint' }, ['Team up with up to 20 players and take down a guild boss together every week. Sign in (Settings, Account & cloud save) to join or start a guild.']),
          btn,
        ]),
      );
      return;
    }
    this.setBusy('Loading…');
    try {
      const [mine, name] = await Promise.all([c.myGuild(), this.controller.leaderboard?.mine() ?? Promise.resolve(null)]);
      if (ticket !== this.loading) return;
      if (mine) {
        this.renderGuild(mine);
      } else if (!name) {
        this.renderNeedName();
      } else {
        const list = await c.openGuilds();
        if (ticket !== this.loading) return;
        this.renderJoin(list);
      }
      setText(this.status, '');
    } catch (err) {
      if (ticket !== this.loading) return;
      setText(this.status, err instanceof CloudError ? err.message : 'Could not load guilds.');
    }
  }

  private renderNeedName(): void {
    const btn = h('button', { class: 'buy-btn buy-btn--ready cloud-btn', type: 'button', 'data-testid': 'guild-pick-name' }, ['Pick a name']);
    btn.addEventListener('click', () => this.openLeaderboard());
    this.body.replaceChildren(
      h('section', { class: 'cloud-section' }, [
        h('p', { class: 'setting-hint' }, ['Guild members see each other by leaderboard name. Pick yours on the Leaderboard page first.']),
        btn,
      ]),
    );
  }

  private renderJoin(list: GuildSummary[]): void {
    const c = this.controller.community!;
    // Create
    const nameInput = h('input', { type: 'text', class: 'cloud-email', maxlength: '20', placeholder: 'Guild name', 'aria-label': 'Guild name', 'data-testid': 'guild-name' });
    const openBox = h('input', { type: 'checkbox', checked: '', 'data-testid': 'guild-open' });
    const createBtn = h('button', { class: 'buy-btn buy-btn--ready cloud-btn', type: 'button', 'data-testid': 'guild-create' }, ['Start a guild']);
    const createNote = h('p', { class: 'setting-hint', 'aria-live': 'polite' });
    createBtn.addEventListener('click', () =>
      void this.act(createBtn, createNote, async () => {
        if (!cleanGuildName(nameInput.value)) throw new CloudError('Guild names use 3 to 20 letters, numbers, spaces, dots, dashes or apostrophes.', 400);
        await c.createGuild(nameInput.value, openBox.checked);
        this.controller.analytics?.track('guild_create', { open: openBox.checked });
      }),
    );
    // Join by code
    const codeInput = h('input', { type: 'text', class: 'cloud-email guild-code-input', maxlength: '6', placeholder: 'Join code', autocapitalize: 'characters', 'aria-label': 'Join code', 'data-testid': 'guild-code' });
    const codeBtn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'guild-join-code' }, ['Join']);
    const codeNote = h('p', { class: 'setting-hint', 'aria-live': 'polite' });
    codeBtn.addEventListener('click', () =>
      void this.act(codeBtn, codeNote, async () => {
        if (codeInput.value.trim().length < 6) throw new CloudError('Join codes have 6 letters and numbers.', 400);
        await c.joinGuild(null, codeInput.value);
        this.controller.analytics?.track('guild_join', { by: 'code' });
      }),
    );
    // Open guilds
    const listNote = h('p', { class: 'setting-hint', 'aria-live': 'polite' });
    const rows = list.map((g) => {
      const join = h('button', { class: 'companion-action', type: 'button', 'data-testid': 'guild-join' }, ['Join']);
      join.addEventListener('click', () =>
        void this.act(join, listNote, async () => {
          await c.joinGuild(g.id, null);
          this.controller.analytics?.track('guild_join', { by: 'list' });
        }),
      );
      return h('li', { class: 'board-row guild-row', 'data-testid': 'guild-row' }, [
        h('span', { class: 'board-name' }, [g.name]),
        h('span', { class: 'board-value' }, [`${g.members}/${GUILD_MAX_MEMBERS}`, h('small', {}, [`Boss ${pct(g.hits, g.hp)}%`])]),
        join,
      ]);
    });

    this.body.replaceChildren(
      h('p', { class: 'panel-intro' }, [
        `Team up with up to ${GUILD_MAX_MEMBERS} players. Every monster you defeat hits your guild's weekly boss (bosses count ${BALANCE.community.guildBoss.bossHits}). When it falls, every member claims ${this.rewardText()}.`,
      ]),
      h('section', { class: 'cloud-section' }, [h('h3', {}, ['Join with a code']), h('div', { class: 'guild-inline' }, [codeInput, codeBtn]), codeNote]),
      h('section', { class: 'journal-section' }, [
        h('h3', {}, ['Open guilds']),
        rows.length ? h('ol', { class: 'board-list', 'data-testid': 'guild-list' }, rows) : h('p', { class: 'setting-hint' }, ['No open guilds yet. Start the first one!']),
        listNote,
      ]),
      h('section', { class: 'cloud-section' }, [
        h('h3', {}, ['Start a guild']),
        nameInput,
        h('label', { class: 'setting setting--toggle' }, [
          h('span', { class: 'setting-text' }, [
            h('span', { class: 'setting-label' }, ['Open to anyone']),
            h('span', { class: 'setting-hint' }, ['Listed for everyone to join. Off: only players with your join code.']),
          ]),
          openBox,
          h('span', { class: 'switch', 'aria-hidden': 'true' }),
        ]),
        createBtn,
        createNote,
      ]),
    );
  }

  private renderGuild(g: MyGuild): void {
    const c = this.controller.community!;
    const hits = g.hits + c.pendingHits();
    const down = hits >= g.hp;
    const reset = formatDuration(Math.ceil(secondsUntilReset('weekly', Date.now())));
    const note = h('p', { class: 'setting-hint', 'aria-live': 'polite', 'data-testid': 'guild-note' });

    const claim = h('button', { class: 'buy-btn buy-btn--ready cloud-btn', type: 'button', 'data-testid': 'guild-claim' }, [`Claim: ${this.rewardText()}`]);
    claim.hidden = !down || g.claimed;
    claim.addEventListener('click', () =>
      void this.act(claim, note, async () => {
        await c.flushHits();
        const ok = await c.claimGuildReward();
        if (!ok) throw new CloudError('The reward is not ready yet, or was already claimed this week.', 400);
        const r = BALANCE.community.guildBoss;
        this.controller.sim.grantReward({ crystals: r.crystals, keys: r.keys, keyMinTier: r.keyMinTier });
        this.controller.saveNow();
        this.controller.audio.play('discovery');
        this.controller.events.emit('toast', { message: `Guild boss reward: +${r.crystals} Realm Crystals and a key.`, tone: 'good' });
        this.controller.analytics?.track('guild_reward', { members: g.members });
      }),
    );

    const codeLine = h('p', { class: 'guild-code', 'data-testid': 'guild-join-code-shown' }, ['Join code: ', h('strong', {}, [g.code])]);
    const copy = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'guild-copy' }, ['Copy']);
    copy.addEventListener('click', () => {
      void navigator.clipboard?.writeText(g.code).then(
        () => this.controller.events.emit('toast', { message: 'Join code copied.', tone: 'info' }),
        () => undefined,
      );
    });
    const toggleOpen = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'guild-toggle-open' }, [g.open ? 'Make invite-only' : 'Open to anyone']);
    toggleOpen.hidden = g.role !== 'leader';
    toggleOpen.addEventListener('click', () => void this.act(toggleOpen, note, () => c.setGuildOpen(!g.open)));

    const leave = h('button', { class: 'text-btn text-btn--danger', type: 'button', 'data-testid': 'guild-leave' }, ['Leave guild']);
    leave.addEventListener('click', () => {
      if (!this.leaveArmed) {
        this.leaveArmed = true;
        setText(leave, 'Tap again to leave');
        return;
      }
      void this.act(leave, note, async () => {
        await c.leaveGuild();
        this.controller.analytics?.track('guild_leave', {});
      });
    });

    const fill = h('div', { class: 'tower-bar-fill' });
    fill.style.transform = `scaleX(${Math.min(1, hits / Math.max(1, g.hp))})`;
    this.body.replaceChildren(
      h('section', { class: 'trial-card guild-card' }, [
        h('div', { class: 'companion-head' }, [h('h3', { 'data-testid': 'guild-title' }, [g.name]), h('span', { class: 'pill' }, [`${g.members}/${GUILD_MAX_MEMBERS}`])]),
        h('p', { class: 'setting-hint' }, [g.open ? 'Open to anyone.' : 'Invite-only: share the join code.', g.role === 'leader' ? ' You lead this guild.' : '']),
        h('div', { class: 'guild-inline' }, [codeLine, copy, toggleOpen]),
      ]),
      h('section', { class: 'trial-card guild-card guild-boss', 'data-testid': 'guild-boss' }, [
        h('h3', {}, [down ? 'Weekly guild boss: defeated!' : 'Weekly guild boss']),
        h('div', { class: 'tower-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(g.hp), 'aria-valuenow': String(Math.min(hits, g.hp)) }, [fill]),
        h('p', { class: 'trial-record', 'data-testid': 'guild-boss-progress' }, [`${Math.min(hits, g.hp).toLocaleString()} / ${g.hp.toLocaleString()} hits (${pct(hits, g.hp)}%)`]),
        h('p', { class: 'setting-hint' }, [
          g.claimed
            ? `You claimed this week's reward. A new boss arrives in ${reset}.`
            : `Every monster you defeat is a hit, bosses count ${BALANCE.community.guildBoss.bossHits}. Reward for every member: ${this.rewardText()}. Resets in ${reset}.`,
        ]),
        claim,
        note,
      ]),
      h('section', { class: 'journal-section' }, [
        h('h3', {}, ['Members this week']),
        h(
          'ol',
          { class: 'board-list', 'data-testid': 'guild-roster' },
          g.roster.map((m, i) =>
            h('li', { class: `board-row${m.you ? ' board-row--me' : ''}` }, [
              h('span', { class: 'board-rank' }, [`#${i + 1}`]),
              h('span', { class: 'board-name' }, [m.name, ...(m.role === 'leader' ? [h('span', { class: 'board-tag board-tag--lead' }, ['leader'])] : []), ...(m.you ? [h('span', { class: 'board-tag' }, ['you'])] : [])]),
              h('span', { class: 'board-value' }, [`${(m.hits + (m.you ? c.pendingHits() : 0)).toLocaleString()} hits`, h('small', {}, [`Best stage ${m.stage}`])]),
            ]),
          ),
        ),
      ]),
      h('div', { class: 'dialog-actions' }, [leave]),
    );
  }

  /** Runs a guild action with a disabled button and a message on failure, then reloads the page. */
  private async act(btn: HTMLButtonElement, note: El, run: () => Promise<void>): Promise<void> {
    btn.disabled = true;
    setText(note, '');
    try {
      await run();
      this.controller.audio.play('ui');
      await this.update();
    } catch (err) {
      setText(note, err instanceof CloudError ? err.message : 'Something went wrong. Try again.');
    } finally {
      btn.disabled = false;
    }
  }
}
