import { BALANCE } from '../../config/balance';
import { getRaidBoss, RAID_SHOP, raidBossForWeek, raidTierRewardText } from '../../content/raids';
import { secondsUntilReset } from '../../content/quests';
import { cleanGuildName, GUILD_MAX_MEMBERS, type GuildSummary, type MyGuild, type RaidBoardEntry, type RaidView } from '../../cloud/Community';
import { payRaid } from '../../cloud/setup';
import { moderationControls } from '../moderationUi';
import { CloudError } from '../../cloud/supabase';
import { formatDuration } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setText, type El } from '../dom';

const pct = (hits: number, hp: number) => Math.min(100, Math.floor((hits / Math.max(1, hp)) * 100));

/**
 * Guilds: create one, browse open guilds or join with a code, and take on the weekly Guild Raid together.
 * Each member has a few timed attempts a day against the Raid Boss; their Raid Points chip away at one shared
 * health bar, and every tier the guild clears pays each member who attacked. Raid Medals buy from the Raid Shop.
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
    return c.inGuild ? 'Guild Raid' : 'Find a guild';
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
          h('p', { class: 'setting-hint' }, ['Team up with up to 20 players and take on a Raid Boss together every week. Sign in (Settings, Account & cloud save) to join or start a guild.']),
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
        const [raid, board] = await Promise.all([c.myRaid().catch(() => null), c.raidBoard().catch(() => [] as RaidBoardEntry[])]);
        if (ticket !== this.loading) return;
        payRaid(this.controller, raid);
        this.renderGuild(mine, raid, board);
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
    const mod = this.controller.moderation;
    const rows = list.flatMap((g) => {
      const join = h('button', { class: 'companion-action', type: 'button', 'data-testid': 'guild-join' }, ['Join']);
      join.addEventListener('click', () =>
        void this.act(join, listNote, async () => {
          await c.joinGuild(g.id, null);
          this.controller.analytics?.track('guild_join', { by: 'list' });
        }),
      );
      const row = h('li', { class: 'board-row guild-row', 'data-testid': 'guild-row' }, [
        h('span', { class: 'board-name' }, [g.name]),
        h('span', { class: 'board-value' }, [`${g.members}/${GUILD_MAX_MEMBERS}`, h('small', {}, ['members'])]),
        join,
      ]);
      if (!mod) return [row];
      const controls = moderationControls(mod, { kind: 'guild', id: g.id, name: g.name }, () => undefined);
      row.classList.add('guild-row--moderated');
      row.append(controls.button);
      return [row, controls.panel];
    });

    this.body.replaceChildren(
      h('p', { class: 'panel-intro' }, [
        `Team up with up to ${GUILD_MAX_MEMBERS} players and take on a Raid Boss every week. You get ${BALANCE.raid.attemptsPerDay} attempts a day, everyone's damage chips at one shared health bar, and every tier your guild clears pays every member who attacked.`,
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

  private renderGuild(g: MyGuild, raid: RaidView | null, board: RaidBoardEntry[]): void {
    const c = this.controller.community!;
    const note = h('p', { class: 'setting-hint', 'aria-live': 'polite', 'data-testid': 'guild-note' });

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

    this.body.replaceChildren(
      h('section', { class: 'trial-card guild-card' }, [
        h('div', { class: 'companion-head' }, [h('h3', { 'data-testid': 'guild-title' }, [g.name]), h('span', { class: 'pill' }, [`${g.members}/${GUILD_MAX_MEMBERS}`])]),
        h('p', { class: 'setting-hint' }, [g.open ? 'Open to anyone.' : 'Invite-only: share the join code.', g.role === 'leader' ? ' You lead this guild.' : '']),
        h('div', { class: 'guild-inline' }, [codeLine, copy, toggleOpen]),
      ]),
      this.raidCard(raid, note),
      this.raidShop(),
      this.raidBoardSection(board),
      h('div', { class: 'dialog-actions' }, [leave]),
    );
  }

  private raidCard(raid: RaidView | null, note: El): El {
    const c = this.controller.community!;
    const cfg = BALANCE.raid;
    const week = raid?.week ?? '';
    const boss = raid ? (getRaidBoss(raid.boss) ?? raidBossForWeek(week)) : null;
    if (!raid || !boss) {
      return h('section', { class: 'trial-card guild-card raid-card', 'data-testid': 'raid-card' }, [
        h('h3', {}, ['Guild Raid']),
        h('p', { class: 'setting-hint' }, ['The raid could not be loaded. Your guild leader may need to update the game database (migration 0007).']),
      ]);
    }
    const reset = formatDuration(Math.ceil(secondsUntilReset('weekly', Date.now())));
    const dayReset = formatDuration(Math.ceil(secondsUntilReset('daily', Date.now())));
    const fill = h('div', { class: 'tower-bar-fill raid-bar-fill' });
    fill.style.transform = `scaleX(${Math.min(1, raid.tierDamage / Math.max(1, raid.tierHp))})`;
    const busy = !!this.controller.main.state.raid || !!this.controller.main.state.tower || this.controller.sim !== this.controller.main;
    const attack = h('button', { class: 'buy-btn buy-btn--ready raid-attack', type: 'button', 'data-testid': 'raid-attack' }, [
      raid.attemptsLeft > 0 ? `Attack · ${raid.attemptsLeft}/${cfg.attemptsPerDay} left today` : `No attempts left · back in ${dayReset}`,
    ]) as HTMLButtonElement;
    attack.disabled = raid.attemptsLeft <= 0 || busy;
    attack.addEventListener('click', () =>
      void this.act(attack, note, async () => {
        if (this.controller.sim !== this.controller.main || this.controller.main.state.tower) {
          throw new CloudError('Leave the Tower or the Rift first.', 400);
        }
        const attempt = await c.startRaidAttempt();
        this.controller.main.startRaid(attempt.boss, attempt.tier, attempt.id);
        this.controller.analytics?.track('raid_attempt', { tier: attempt.tier });
      }),
    );
    const practice = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'raid-practice' }, ['Practice (no score)']) as HTMLButtonElement;
    practice.disabled = busy;
    practice.addEventListener('click', () => {
      if (busy) return;
      this.controller.main.startRaid(boss.id, raid.tier, null);
    });
    const abilities = boss.fight.abilities.map((a) => h('li', {}, [h('b', {}, [a.name]), ` ${a.description}`]));
    return h('section', { class: 'trial-card guild-card raid-card', 'data-testid': 'raid-card' }, [
      h('div', { class: 'companion-head' }, [
        h('h3', {}, [`${boss.name}, ${boss.title}`]),
        h('span', { class: 'pill raid-tier', 'data-testid': 'raid-tier' }, [`Tier ${raid.tier}`]),
      ]),
      h('p', { class: 'setting-hint' }, [boss.lore]),
      h('div', { class: 'tower-bar raid-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(raid.tierHp), 'aria-valuenow': String(raid.tierDamage) }, [fill]),
      h('p', { class: 'trial-record', 'data-testid': 'raid-progress' }, [
        `${raid.tierDamage.toLocaleString()} / ${raid.tierHp.toLocaleString()} Raid Points (${pct(raid.tierDamage, raid.tierHp)}%) · ${raid.tier - 1} tier${raid.tier === 2 ? '' : 's'} cleared`,
      ]),
      h('p', { class: 'setting-hint' }, [
        `Clearing tier ${raid.tier} pays every member who attacked this week: ${raidTierRewardText(raid.tier, cfg)}. New boss in ${reset}.`,
      ]),
      attack,
      h('div', { class: 'guild-inline' }, [practice, h('span', { class: 'setting-hint' }, [`Your week: ${raid.myPoints.toLocaleString()} points in ${raid.myAttempts} attempt${raid.myAttempts === 1 ? '' : 's'}`])]),
      note,
      h('details', { class: 'raid-how' }, [
        h('summary', {}, ['How raids work']),
        h('p', { class: 'setting-hint' }, [
          `Each attempt is a ${cfg.attemptSeconds}-second fight. 100 Raid Points is what your own companions and steady tapping deal in that time, so every member counts whatever their stage. Abilities, crits and quick taps score more, on a sliding scale: ten times the damage is about 100 points more. Bring the boss down inside the time for a bonus for every second left. Each attempt also pays Raid Medals.`,
        ]),
        h('ul', { class: 'raid-abilities' }, abilities),
      ]),
      h('h4', { class: 'raid-sub' }, ['This week']),
      h(
        'ol',
        { class: 'board-list', 'data-testid': 'raid-roster' },
        raid.members.map((m, i) =>
          h('li', { class: `board-row${m.you ? ' board-row--me' : ''}` }, [
            h('span', { class: 'board-rank' }, [`#${i + 1}`]),
            h('span', { class: 'board-name' }, [m.name, ...(m.you ? [h('span', { class: 'board-tag' }, ['you'])] : [])]),
            h('span', { class: 'board-value' }, [`${m.points.toLocaleString()} pts`, h('small', {}, [`${m.attempts} attempt${m.attempts === 1 ? '' : 's'}`])]),
          ]),
        ),
      ),
    ]);
  }

  private raidShop(): El {
    const sim = this.controller.main;
    const medals = sim.state.raidProgress.medals;
    const rows = RAID_SHOP.map((item) => {
      const lock = sim.raidShopLockReason(item.id);
      const owned = lock === 'Owned';
      const buy = h('button', { class: `companion-action${lock ? '' : ' buy-btn--ready'}`, type: 'button', 'data-testid': `raid-buy-${item.id}` }, [owned ? 'Owned' : `${item.cost}`]) as HTMLButtonElement;
      buy.disabled = lock !== null;
      buy.addEventListener('click', () => {
        if (sim.buyRaidItem(item.id)) {
          this.controller.saveNow();
          this.controller.audio.play('upgrade');
          this.controller.events.emit('toast', { message: `${item.name} bought.`, tone: 'good' });
          void this.update();
        }
      });
      return h('li', { class: 'board-row raid-shop-row' }, [
        h('span', { class: 'board-name' }, [item.name, h('small', { class: 'raid-shop-desc' }, [item.description])]),
        buy,
      ]);
    });
    return h('section', { class: 'journal-section raid-shop', 'data-testid': 'raid-shop' }, [
      h('div', { class: 'companion-head' }, [h('h3', {}, ['Raid Shop']), h('span', { class: 'pill', 'data-testid': 'raid-medals' }, [`${medals.toLocaleString()} Raid Medals`])]),
      h('ol', { class: 'board-list' }, rows),
    ]);
  }

  private raidBoardSection(board: RaidBoardEntry[]): El {
    return h('section', { class: 'journal-section', 'data-testid': 'raid-board' }, [
      h('h3', {}, ['Top guilds this week']),
      board.length
        ? h(
            'ol',
            { class: 'board-list' },
            board.map((b) =>
              h('li', { class: `board-row${b.mine ? ' board-row--me' : ''}` }, [
                h('span', { class: 'board-rank' }, [`#${b.rank}`]),
                h('span', { class: 'board-name' }, [b.name]),
                h('span', { class: 'board-value' }, [`Tier ${b.tier}`, h('small', {}, [`${b.total.toLocaleString()} pts`])]),
              ]),
            ),
          )
        : h('p', { class: 'setting-hint' }, ['No guild has attacked yet this week.']),
    ]);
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
