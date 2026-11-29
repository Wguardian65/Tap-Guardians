import { BALANCE } from '../../config/balance';
import { ABILITIES, describeAbilityEffect, type AbilityDef } from '../../content/abilities';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { abilityStatsAt } from '../../systems/abilities';
import { h, icon, setClass, setText, type El } from '../dom';

interface CardRefs {
  root: El;
  level: El;
  now: El;
  next: El;
  mana: El;
  cooldown: El;
  duration: El;
  lock: El;
  action: HTMLButtonElement;
  actionLabel: El;
  cost: El;
}

const seconds = (value: number): string => `${Number(value.toFixed(1))}s`;

/** The Guardian's abilities: learn each with gold once the Guardian is strong enough, then keep levelling it. Cards update in place. */
export class AbilitiesPanel {
  readonly el: El;
  private cards = new Map<string, CardRefs>();
  private summary: El;
  private controller: GameController;

  constructor(controller: GameController) {
    this.controller = controller;
    this.summary = h('p', { class: 'panel-intro', 'data-testid': 'ability-summary' });
    const list = h('div', { class: 'ability-list' });
    for (const def of ABILITIES) {
      const card = this.buildCard(def);
      this.cards.set(def.id, card);
      list.append(card.root);
    }
    list.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-ability-buy]');
      if (!btn || btn.disabled) return;
      this.controller.buyAbility(btn.dataset.abilityBuy!);
      this.update();
    });
    this.el = h('section', { class: 'abilities-panel', 'data-testid': 'abilities-panel', 'aria-label': 'Abilities' }, [
      h('h3', { class: 'sub-head' }, ['Abilities']),
      this.summary,
      list,
    ]);
  }

  private buildCard(def: AbilityDef): CardRefs {
    const level = h('span', { class: 'ability-card-level', 'data-testid': `ability-level-${def.id}` });
    const now = h('span', { class: 'ability-now' });
    const next = h('span', { class: 'ability-next' });
    const mana = h('span', {});
    const cooldown = h('span', {});
    const duration = h('span', {});
    const lock = h('p', { class: 'companion-lock ability-lock' });
    const actionLabel = h('span', { class: 'companion-action-label' });
    const cost = h('span', { class: 'buy-cost' });
    const action = h('button', { class: 'companion-action', type: 'button', 'data-ability-buy': def.id, 'data-testid': `ability-buy-${def.id}` }, [
      actionLabel,
      h('span', { class: 'companion-cost' }, [icon('gold', 'icon icon--xs'), cost]),
    ]);
    const root = h('article', { class: 'ability-card', 'data-ability-card': def.id, 'data-testid': `ability-card-${def.id}` }, [
      h('div', { class: 'ability-card-badge', 'aria-hidden': 'true' }, [icon(def.icon, 'icon ability-card-icon')]),
      h('div', { class: 'companion-body' }, [
        h('div', { class: 'companion-head' }, [h('h3', {}, [def.name]), level]),
        h('p', { class: 'companion-title' }, [def.description]),
        h('dl', { class: 'companion-stats ability-effects' }, [
          h('dt', {}, ['Effect']),
          h('dd', {}, [now]),
          h('dt', {}, ['Next level']),
          h('dd', {}, [next]),
        ]),
        h('dl', { class: 'companion-stats' }, [
          h('dt', {}, ['Mana']),
          h('dd', {}, [mana]),
          h('dt', {}, ['Cooldown']),
          h('dd', {}, [cooldown]),
          h('dt', {}, ['Lasts']),
          h('dd', {}, [duration]),
        ]),
        lock,
      ]),
      h('div', { class: 'companion-buttons' }, [action]),
    ]);
    return { root, level, now, next, mana, cooldown, duration, lock, action, actionLabel, cost };
  }

  update(): void {
    const c = this.controller;
    const s = c.sim.state;
    const max = BALANCE.abilities.maxLevel;
    const learned = ABILITIES.filter((d) => (s.abilities[d.id]?.level ?? 0) > 0).length;
    setText(this.summary, `${learned} of ${ABILITIES.length} learned. Buy an ability with gold once your Guardian reaches its level, then raise it up to level ${max} to hit harder, last longer and recharge faster. Learned abilities appear above the tabs.`);

    for (const def of ABILITIES) {
      const refs = this.cards.get(def.id);
      const quote = c.sim.quoteAbility(def.id);
      if (!refs || !quote) continue;
      const { level, unlocked, maxed } = quote;
      const learnedNow = level > 0;
      const shown = abilityStatsAt(def, Math.max(1, level), c.sim.cfg);
      const upcoming = abilityStatsAt(def, Math.min(max, level + 1), c.sim.cfg);

      setClass(refs.root, 'ability-card--locked', !unlocked && !learnedNow);
      setClass(refs.root, 'ability-card--learned', learnedNow);
      setText(refs.level, learnedNow ? `Lv ${level} / ${max}` : 'Not learned');
      setText(refs.now, `${shown.effects.map(describeAbilityEffect).join(' · ')}${learnedNow ? '' : ' (at Lv 1)'}`);
      setText(refs.next, maxed ? 'Max level' : upcoming.effects.map(describeAbilityEffect).join(' · '));
      setText(refs.mana, String(shown.manaCost));
      setText(refs.cooldown, seconds(shown.cooldownSeconds));
      setText(refs.duration, seconds(shown.durationSeconds));
      setText(refs.lock, !unlocked && !learnedNow ? `Unlocks at Guardian Lv ${def.unlockLevel}.` : '');

      setText(refs.actionLabel, maxed ? 'Max level' : learnedNow ? `Upgrade to ${quote.nextLevel}` : 'Learn');
      refs.cost.parentElement!.hidden = maxed;
      setText(refs.cost, maxed ? '' : formatNumber(quote.cost, { notation: c.settings.notation }));
      refs.action.disabled = !quote.affordable;
      setClass(refs.action, 'companion-action--ready', quote.affordable);
    }
  }
}
