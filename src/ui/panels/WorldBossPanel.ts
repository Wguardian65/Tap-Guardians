import { BALANCE } from '../../config/balance';
import { CHEST_TIERS } from '../../content/chests';
import { weekendBoundary } from '../../content/weekend';
import { getWorldBoss, worldBossFor, worldBossTierReward, worldBossWeekend } from '../../content/worldBoss';
import type { WorldBossView } from '../../cloud/Community';
import { payWorldBoss } from '../../cloud/setup';
import { CloudError } from '../../cloud/supabase';
import { formatDuration } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setText, type El } from '../dom';
import { setMonsterPortrait } from '../monsterPortrait';

const DAY_MS = 86_400_000;

function rewardText(tier: number): string {
  const r = worldBossTierReward(tier);
  return `${r.crystals} Realm Crystals and a ${CHEST_TIERS[r.keyMinTier]?.keyName ?? 'key'}`;
}

/**
 * World Boss weekends: on Saturday and Sunday (UTC) every signed-in player attacks one shared health bar. Attempts are
 * 30-second fights scored like Guild Raids; each tier the world clears pays everyone who attacked, after the weekend.
 */
export class WorldBossPanel {
  readonly el: El;
  private readonly controller: GameController;
  private readonly openSettings: () => void;
  private readonly onFight: () => void;
  private readonly status: El;
  private readonly body: El;
  private loading = 0;
  /** The last view loaded, for the Today page and the menu tile. */
  view: WorldBossView | null = null;

  constructor(controller: GameController, hooks: { openSettings: () => void; onFight: () => void }) {
    this.controller = controller;
    this.openSettings = hooks.openSettings;
    this.onFight = hooks.onFight;
    this.status = h('p', { class: 'setting-hint board-status', 'aria-live': 'polite', 'data-testid': 'wb-status' });
    this.body = h('div', { class: 'wb-body' });
    this.el = h('div', { class: 'board wb', 'data-testid': 'wb-panel' }, [this.body, this.status]);
  }

  /** Short text for the menu tile. */
  headline(): string {
    const now = Date.now();
    if (this.controller.main.weekendActive) return `${worldBossFor(worldBossWeekend(now)).name} is here!`;
    return `Returns in ${formatDuration(Math.ceil((weekendBoundary(now) - now) / 1000))}`;
  }

  async update(): Promise<void> {
    const c = this.controller.community;
    const ticket = ++this.loading;
    const now = Date.now();
    const active = this.controller.main.weekendActive;
    // On weekdays the panel previews the next weekend's boss.
    const weekend = active ? worldBossWeekend(now) : worldBossWeekend(now + 7 * DAY_MS);
    const boss = worldBossFor(weekend);
    this.renderIntro(boss.id, active, null);
    if (!c) {
      setText(this.status, 'The World Boss needs online accounts, which this version of the game does not have.');
      return;
    }
    if (!c.signedIn) {
      setText(this.status, '');
      const btn = h('button', { class: 'buy-btn buy-btn--ready cloud-btn', type: 'button', 'data-testid': 'wb-sign-in' }, ['Sign in to fight']);
      btn.addEventListener('click', () => this.openSettings());
      this.body.append(h('p', { class: 'setting-hint' }, ['Sign in (Settings → Account) to join the fight with every other Guardian.']), btn);
      return;
    }
    setText(this.status, 'Loading…');
    try {
      const view = await c.myWorldBoss();
      if (ticket !== this.loading) return;
      this.view = view;
      setText(this.status, '');
      if (view) {
        payWorldBoss(this.controller, view);
        this.renderIntro(active ? view.boss : boss.id, active, view);
      }
    } catch (e) {
      if (ticket !== this.loading) return;
      setText(this.status, e instanceof CloudError && e.status === 404 ? 'The World Boss is not set up yet (database migration 0013).' : 'Could not load the World Boss. Check your connection.');
    }
  }

  private renderIntro(bossId: string, active: boolean, view: WorldBossView | null): void {
    const boss = getWorldBoss(bossId) ?? worldBossFor(worldBossWeekend(Date.now()));
    const now = Date.now();
    const left = formatDuration(Math.ceil((weekendBoundary(now) - now) / 1000));
    const portrait = h('div', { class: 'wb-portrait', 'aria-hidden': 'true' });
    setMonsterPortrait(portrait, boss.monsterId);
    const head = h('section', { class: `wb-hero${active ? ' wb-hero--live' : ''}`, 'data-testid': 'wb-hero' }, [
      portrait,
      h('div', { class: 'wb-hero-text' }, [
        h('span', { class: 'wb-when' }, [active ? `Live now · ends in ${left}` : `Next weekend · arrives in ${left}`]),
        h('h3', {}, [boss.name]),
        h('p', { class: 'wb-title' }, [boss.title]),
        h('p', { class: 'setting-hint' }, [boss.lore]),
      ]),
    ]);
    const parts: El[] = [head];
    if (view && active) {
      const fill = h('div', { class: 'tower-bar-fill wb-bar-fill' });
      fill.style.transform = `scaleX(${Math.min(1, view.tierDamage / Math.max(1, view.tierHp))})`;
      const busy = !!this.controller.main.state.raid || !!this.controller.main.state.tower || this.controller.sim !== this.controller.main;
      const attack = h('button', { class: 'buy-btn buy-btn--ready wb-attack', type: 'button', 'data-testid': 'wb-attack' }, [
        view.attemptsLeft > 0 ? `Attack · ${view.attemptsLeft}/${BALANCE.worldBoss.attemptsPerDay} left today` : 'No attacks left today',
      ]) as HTMLButtonElement;
      attack.disabled = view.attemptsLeft <= 0 || busy;
      attack.addEventListener('click', () => void this.attack(attack));
      parts.push(
        h('section', { class: 'trial-card wb-card' }, [
          h('div', { class: 'companion-head' }, [h('h3', {}, ['Shared health']), h('span', { class: 'pill', 'data-testid': 'wb-tier' }, [`Tier ${view.tier}`])]),
          h('div', { class: 'tower-bar wb-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(view.tierHp), 'aria-valuenow': String(view.tierDamage) }, [fill]),
          h('p', { class: 'trial-record', 'data-testid': 'wb-progress' }, [
            `${view.tierDamage.toLocaleString('en-US')} / ${view.tierHp.toLocaleString('en-US')} points · ${view.tier - 1} tier${view.tier === 2 ? '' : 's'} cleared · ${view.players.toLocaleString('en-US')} Guardian${view.players === 1 ? '' : 's'} fighting`,
          ]),
          h('p', { class: 'setting-hint' }, [`Clearing tier ${view.tier} pays everyone who attacked: ${rewardText(view.tier)}. Paid after the weekend.`]),
          ...(busy ? [h('p', { class: 'setting-hint' }, ['Finish your Tower climb, Rift run or raid first.'])] : []),
          attack,
        ]),
      );
    } else if (!active) {
      parts.push(
        h('section', { class: 'trial-card wb-card' }, [
          h('p', {}, [`Every Saturday and Sunday (UTC) a World Boss appears with one health bar for every player. You get ${BALANCE.worldBoss.attemptsPerDay} attacks a day; each tier the world clears pays everyone who attacked.`]),
          ...(view && view.prev.cleared > 0 ? [h('p', { class: 'trial-record' }, [`Last weekend the world cleared ${view.prev.cleared} tier${view.prev.cleared === 1 ? '' : 's'}.`])] : []),
        ]),
      );
    }
    if (view && view.top.length > 0) {
      parts.push(
        h('h4', { class: 'raid-sub' }, [active ? 'Top attackers' : 'Last weekend’s top attackers']),
        h(
          'ol',
          { class: 'board-list', 'data-testid': 'wb-top' },
          view.top.map((row) =>
            h('li', { class: `board-row${row.you ? ' board-row--you' : ''}` }, [
              h('span', { class: 'board-rank' }, [`#${row.rank}`]),
              h('span', { class: 'board-name' }, [row.you ? 'You' : row.name]),
              h('span', { class: 'board-score' }, [row.points.toLocaleString('en-US')]),
            ]),
          ),
        ),
      );
      if (view.myRank && !view.top.some((r) => r.you)) {
        parts.push(h('p', { class: 'setting-hint' }, [`You: #${view.myRank} with ${view.myPoints.toLocaleString('en-US')} points.`]));
      }
    }
    this.body.replaceChildren(...parts);
  }

  private async attack(btn: HTMLButtonElement): Promise<void> {
    const c = this.controller.community;
    if (!c || btn.disabled) return;
    btn.disabled = true;
    try {
      if (this.controller.sim !== this.controller.main || this.controller.main.state.tower || this.controller.main.state.raid) {
        throw new CloudError('Leave the Tower or the Rift first.', 400);
      }
      const attempt = await c.startWorldBossAttempt();
      if (this.controller.main.startRaid(attempt.boss, attempt.tier, attempt.id)) {
        this.controller.analytics?.track('world_boss_attempt', { tier: attempt.tier });
        this.onFight();
      }
    } catch (e) {
      const msg = e instanceof CloudError ? e.message : '';
      setText(this.status, /NO_ATTEMPTS/.test(msg) ? 'No attacks left today.' : /NOT_WEEKEND/.test(msg) ? 'The World Boss has left until next weekend.' : msg || 'Could not start the attack. Check your connection.');
      btn.disabled = false;
    }
  }
}
