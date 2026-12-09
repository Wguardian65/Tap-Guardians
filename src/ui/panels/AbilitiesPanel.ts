import { BALANCE } from '../../config/balance';
import { ABILITIES, describeAbilityEffect, type AbilityDef } from '../../content/abilities';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { abilityStatsAt } from '../../systems/abilities';
import { h, icon, setClass, setText, type El } from '../dom';

interface TileRefs {
  root: El;
  pick: HTMLButtonElement;
  ring: El;
  level: El;
  lock: El;
  action: HTMLButtonElement;
  actionLabel: El;
  cost: El;
}

const seconds = (value: number): string => `${Number(value.toFixed(1))}s`;

/**
 * The Guardian's abilities as a grid of round icons: each shows its level (as a ring and a number) and a Learn or
 * Upgrade button with its price. Tapping an icon shows that ability's details underneath. Tiles update in place.
 */
export class AbilitiesPanel {
  readonly el: El;
  private tiles = new Map<string, TileRefs>();
  private summary: El;
  private help: El;
  private detail: El;
  private selected: string = ABILITIES[0].id;
  private controller: GameController;

  constructor(controller: GameController) {
    this.controller = controller;
    this.summary = h('span', { 'data-testid': 'ability-summary' });
    const helpBtn = h('button', { type: 'button', class: 'info-btn', 'aria-label': 'How abilities work', 'aria-expanded': 'false' }, ['i']) as HTMLButtonElement;
    this.help = h('p', { class: 'ability-help', hidden: '' }, [
      `Learn an ability with gold once your Guardian reaches its level, then raise it up to level ${BALANCE.abilities.maxLevel} to hit harder, last longer and recharge faster. Learned abilities appear as round buttons above the tabs; tap one in battle to cast it with mana.`,
    ]);
    helpBtn.addEventListener('click', () => {
      this.help.hidden = !this.help.hidden;
      helpBtn.setAttribute('aria-expanded', String(!this.help.hidden));
    });
    const grid = h('div', { class: 'ability-grid' });
    for (const def of ABILITIES) {
      const tile = this.buildTile(def);
      this.tiles.set(def.id, tile);
      grid.append(tile.root);
    }
    this.detail = h('div', { class: 'ability-detail', 'data-testid': 'ability-detail' });
    grid.addEventListener('click', (e) => {
      const target = e.target as El;
      const buy = target.closest<HTMLButtonElement>('button[data-ability-buy]');
      if (buy) {
        if (buy.disabled) return;
        this.selected = buy.dataset.abilityBuy!;
        this.controller.buyAbility(this.selected);
        this.update();
        return;
      }
      const pick = target.closest<HTMLElement>('[data-ability-pick]');
      if (pick) {
        this.selected = pick.dataset.abilityPick!;
        this.update();
      }
    });
    this.el = h('section', { class: 'abilities-panel', 'data-testid': 'abilities-panel', 'aria-label': 'Abilities' }, [
      h('div', { class: 'ability-head' }, [h('h3', { class: 'sub-head' }, ['Abilities']), h('p', { class: 'ability-summary' }, [this.summary, helpBtn])]),
      this.help,
      grid,
      this.detail,
    ]);
  }

  private buildTile(def: AbilityDef): TileRefs {
    const ring = h('span', { class: 'ability-tile-ring', 'aria-hidden': 'true' });
    const level = h('span', { class: 'ability-card-level', 'data-testid': `ability-level-${def.id}` });
    const lock = h('span', { class: 'companion-lock ability-lock' });
    const pick = h('button', { type: 'button', class: 'ability-tile-pick', 'data-ability-pick': def.id, 'aria-label': `${def.name} details` }, [
      ring,
      h('span', { class: 'ability-card-badge', 'aria-hidden': 'true' }, [icon(def.icon, 'icon ability-card-icon')]),
    ]) as HTMLButtonElement;
    const actionLabel = h('span', { class: 'companion-action-label' });
    const cost = h('span', { class: 'buy-cost' });
    const action = h('button', { class: 'companion-action ability-tile-action', type: 'button', 'data-ability-buy': def.id, 'data-testid': `ability-buy-${def.id}` }, [
      actionLabel,
      h('span', { class: 'companion-cost' }, [icon('gold', 'icon icon--xs'), cost]),
    ]) as HTMLButtonElement;
    const root = h('article', { class: 'ability-card ability-tile', 'data-ability-card': def.id, 'data-testid': `ability-card-${def.id}` }, [
      pick,
      h('span', { class: 'ability-tile-name' }, [def.name]),
      level,
      lock,
      action,
    ]);
    return { root, pick, ring, level, lock, action, actionLabel, cost };
  }

  update(): void {
    const c = this.controller;
    const s = c.sim.state;
    const max = BALANCE.abilities.maxLevel;
    const learned = ABILITIES.filter((d) => (s.abilities[d.id]?.level ?? 0) > 0).length;
    setText(this.summary, `${learned} of ${ABILITIES.length} learned`);

    for (const def of ABILITIES) {
      const refs = this.tiles.get(def.id);
      const quote = c.sim.quoteAbility(def.id);
      if (!refs || !quote) continue;
      const { level, unlocked, maxed } = quote;
      const learnedNow = level > 0;
      setClass(refs.root, 'ability-card--locked', !unlocked && !learnedNow);
      setClass(refs.root, 'ability-card--learned', learnedNow);
      setClass(refs.root, 'ability-tile--selected', def.id === this.selected);
      refs.pick.setAttribute('aria-pressed', String(def.id === this.selected));
      refs.ring.style.setProperty('--fill', `${Math.round((level / max) * 360)}deg`);
      setText(refs.level, learnedNow ? `Lv ${level} / ${max}` : 'Not learned');
      setText(refs.lock, !unlocked && !learnedNow ? `Unlocks at Guardian Lv ${def.unlockLevel}.` : '');
      setText(refs.actionLabel, maxed ? 'Max' : learnedNow ? 'Upgrade' : 'Learn');
      refs.cost.parentElement!.hidden = maxed;
      setText(refs.cost, maxed ? '' : formatNumber(quote.cost, { notation: c.settings.notation }));
      refs.action.disabled = !quote.affordable;
      setClass(refs.action, 'companion-action--ready', quote.affordable);
    }
    this.renderDetail();
  }

  /** Details of the selected ability: what it does now and next, and its mana, cooldown and duration. */
  private renderDetail(): void {
    const c = this.controller;
    const def = ABILITIES.find((d) => d.id === this.selected) ?? ABILITIES[0];
    const quote = c.sim.quoteAbility(def.id);
    if (!quote) return;
    const max = BALANCE.abilities.maxLevel;
    const { level, maxed } = quote;
    const shown = abilityStatsAt(def, Math.max(1, level), c.sim.cfg);
    const upcoming = abilityStatsAt(def, Math.min(max, level + 1), c.sim.cfg);
    const key = `${def.id}|${level}`;
    if (this.detail.dataset.key === key) return;
    this.detail.dataset.key = key;
    const row = (label: string, value: string) => [h('dt', {}, [label]), h('dd', {}, [value])];
    this.detail.replaceChildren(
      h('div', { class: 'ability-detail-head' }, [
        h('span', { class: 'ability-card-badge', 'aria-hidden': 'true' }, [icon(def.icon, 'icon ability-card-icon')]),
        h('div', {}, [h('h4', {}, [def.name]), h('p', { class: 'companion-title' }, [def.description])]),
      ]),
      h('dl', { class: 'companion-stats ability-effects' }, [
        ...row('Effect', `${shown.effects.map(describeAbilityEffect).join(' · ')}${level > 0 ? '' : ' (at Lv 1)'}`),
        ...row('Next level', maxed ? 'Max level' : upcoming.effects.map(describeAbilityEffect).join(' · ')),
      ]),
      h('dl', { class: 'companion-stats ability-numbers' }, [
        ...row('Mana', String(shown.manaCost)),
        ...row('Cooldown', seconds(shown.cooldownSeconds)),
        ...row('Lasts', seconds(shown.durationSeconds)),
      ]),
    );
  }
}
