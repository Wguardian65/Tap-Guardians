import { COMPANIONS, companionPortraitUrl, type CompanionDef } from '../../content/companions';
import { formatBonus, STAT_INFO } from '../../content/stats';
import { formatNumber } from '../../core/format';
import { BUY_MODES, type BuyMode } from '../../economy/formulas';
import type { GameController } from '../../game/GameController';
import { canRecruit, companionPassive, companionRecruitCost, MAX_SHOWN_COMPANIONS, milestonesReached, quoteCompanionPurchase, shownCompanions } from '../../systems/companions';
import { h, setClass, setText, type El } from '../dom';

interface CardRefs {
  root: El;
  level: El;
  dps: El;
  passive: El;
  next: El;
  lock: El;
  action: HTMLButtonElement;
  actionLabel: El;
  cost: El;
  show: HTMLButtonElement;
}

const ATTACK_LABEL = { melee: 'Melee', ranged: 'Ranged', magic: 'Magic' } as const;

/** Recruit and upgrade companions. Cards are built once and updated in place so frequent gold changes never rebuild the DOM under the cursor. */
export class CompanionsPanel {
  readonly el: El;
  private cards = new Map<string, CardRefs>();
  private summary: El;
  private buyModes: El;
  private controller: GameController;

  constructor(controller: GameController) {
    this.controller = controller;
    this.summary = h('p', { class: 'panel-intro', 'data-testid': 'companion-summary' });
    this.buyModes = h('div', { class: 'segmented companion-buy-modes', role: 'radiogroup', 'aria-label': 'Companion upgrade amount', 'data-testid': 'companion-buy-modes' });
    for (const mode of BUY_MODES) {
      this.buyModes.append(
        h('button', { type: 'button', role: 'radio', 'data-mode': String(mode), 'data-testid': `companion-buy-mode-${mode}` }, [
          mode === 'max' ? 'MAX' : `×${mode}`,
        ]),
      );
    }
    this.buyModes.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-mode]');
      if (!btn) return;
      const raw = btn.dataset.mode!;
      this.controller.setBuyMode((raw === 'max' ? 'max' : Number(raw)) as BuyMode);
      this.controller.audio.play('ui');
      this.update();
    });

    const list = h('div', { class: 'companion-list' });
    for (const def of COMPANIONS) {
      const card = this.buildCard(def);
      this.cards.set(def.id, card);
      list.append(card.root);
    }
    list.addEventListener('click', (e) => {
      const toggle = (e.target as El).closest<HTMLButtonElement>('button[data-companion-show]');
      if (toggle) {
        if (!toggle.disabled) this.controller.toggleCompanionShown(toggle.dataset.companionShow!);
        return;
      }
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-companion]');
      if (!btn || btn.disabled) return;
      const id = btn.dataset.companion!;
      const recruited = !!this.controller.sim.state.companions[id];
      if (recruited) this.controller.upgradeCompanion(id);
      else this.controller.recruitCompanion(id);
    });
    this.el = h('div', { class: 'companions-panel', 'data-testid': 'companions-panel' }, [
      this.summary,
      h('div', { class: 'companion-toolbar' }, [
        h('span', { class: 'companion-toolbar-label' }, ['Upgrade amount']),
        this.buyModes,
      ]),
      list,
    ]);
  }

  private buildCard(def: CompanionDef): CardRefs {
    const level = h('span', { class: 'companion-level', 'data-testid': `companion-level-${def.id}` });
    const dps = h('span', { class: 'companion-dps' });
    const passive = h('span', { class: 'companion-passive' });
    const next = h('span', { class: 'companion-next' });
    const lock = h('p', { class: 'companion-lock' });
    const cost = h('span', { class: 'buy-cost' });
    const actionLabel = h('span', { class: 'companion-action-label' });
    const action = h('button', { class: 'companion-action', type: 'button', 'data-companion': def.id, 'data-testid': `companion-action-${def.id}` }, [
      actionLabel,
      h('span', { class: 'companion-cost' }, [cost]),
    ]);
    const show = h('button', { class: 'companion-show', type: 'button', 'data-companion-show': def.id, 'data-testid': `companion-show-${def.id}`, 'aria-pressed': 'false' }, ['On the field']);
    const root = h('article', { class: 'companion-card', 'data-companion-card': def.id }, [
      this.portrait(def),
      h('div', { class: 'companion-body' }, [
        h('div', { class: 'companion-head' }, [
          h('h3', {}, [def.name]),
          h('span', { class: 'companion-attack' }, [ATTACK_LABEL[def.attack]]),
        ]),
        h('p', { class: 'companion-title' }, [def.title]),
        h('p', { class: 'companion-lore' }, [def.lore]),
        h('dl', { class: 'companion-stats' }, [
          h('dt', {}, ['Level']),
          h('dd', {}, [level]),
          h('dt', {}, ['Damage/s']),
          h('dd', {}, [dps]),
          h('dt', {}, ['Passive']),
          h('dd', {}, [passive]),
          h('dt', {}, ['Next']),
          h('dd', {}, [next]),
        ]),
        lock,
      ]),
      h('div', { class: 'companion-buttons' }, [action, show]),
    ]);
    return { root, level, dps, passive, next, lock, action, actionLabel, cost, show };
  }

  /** The companion's card portrait, with a letter badge kept underneath in case the file is missing. */
  private portrait(def: CompanionDef): El {
    const img = h('img', { class: 'companion-portrait', src: companionPortraitUrl(def.id), alt: '', loading: 'lazy', draggable: 'false' });
    img.addEventListener('error', () => img.remove());
    return h('div', { class: 'companion-badge companion-badge--art', style: `--badge: ${def.art.palette.accent}`, 'aria-hidden': 'true' }, [def.name.charAt(0), img]);
  }

  update(): void {
    const c = this.controller;
    const s = c.sim.state;
    const recruitedCount = Object.keys(s.companions).length;
    const shown = shownCompanions(s.companions, s.cosmetics.shownCompanions);
    const shownIds = new Set(shown.map((d) => d.id));
    setText(
      this.summary,
      `${recruitedCount} of ${COMPANIONS.length} recruited. Each companion strikes on its own, seen or not. ${shown.length} of ${MAX_SHOWN_COMPANIONS} are on the battlefield; use On the field to pick who.`,
    );

    for (const btn of this.buyModes.querySelectorAll<HTMLButtonElement>('button')) {
      btn.setAttribute('aria-checked', String(btn.dataset.mode === String(c.buyMode)));
    }

    for (const def of COMPANIONS) {
      const refs = this.cards.get(def.id);
      if (!refs) continue;
      const level = s.companions[def.id] ?? 0;
      const recruited = level > 0;
      const unlocked = recruited || canRecruit(def, s.companions);
      setClass(refs.root, 'companion-card--recruited', recruited);
      setClass(refs.root, 'companion-card--locked', !unlocked);
      setText(refs.level, recruited ? String(level) : '—');
      setText(refs.dps, recruited ? formatNumber(c.sim.companionDps(def.id), { notation: c.settings.notation }) : '—');

      const passive = companionPassive(def, Math.max(1, level));
      setText(refs.passive, recruited ? `${formatBonus(passive.stat, passive.value)} ${STAT_INFO[passive.stat].label}` : `${formatBonus(def.passive.stat, def.passive.perMilestone)} ${STAT_INFO[def.passive.stat].label} per milestone`);

      const reached = milestonesReached(level, def.milestones);
      const nextMilestone = def.milestones[reached];
      setText(refs.next, recruited ? (nextMilestone ? `Level ${nextMilestone}` : 'All milestones reached') : `Level ${def.milestones[0]}`);

      if (!unlocked) {
        const previous = COMPANIONS.find((p) => p.tier === def.tier - 1);
        setText(refs.lock, previous ? `Recruit ${previous.name} first.` : '');
      } else {
        setText(refs.lock, '');
      }

      const onField = shownIds.has(def.id);
      refs.show.hidden = !recruited;
      refs.show.setAttribute('aria-pressed', String(onField));
      refs.show.disabled = !onField && shown.length >= MAX_SHOWN_COMPANIONS;
      refs.show.title = refs.show.disabled ? `Hide one of the ${MAX_SHOWN_COMPANIONS} shown companions first.` : onField ? 'Hide from the battlefield' : 'Show on the battlefield';
      setClass(refs.show, 'companion-show--on', onField);

      if (recruited) {
        const quote = quoteCompanionPurchase(def, level, s.gold, c.buyMode, c.sim.cfg);
        const label = c.buyMode === 'max'
          ? (quote.affordable ? `Upgrade ×${quote.levels}` : 'Upgrade Max')
          : `Upgrade ×${quote.levels}`;
        setText(refs.actionLabel, label);
        setText(refs.cost, formatNumber(quote.cost, { notation: c.settings.notation }));
        refs.action.disabled = !quote.affordable;
        setClass(refs.action, 'companion-action--ready', quote.affordable);
      } else {
        const cost = companionRecruitCost(def, c.sim.cfg);
        const affordable = s.gold.gte(cost);
        setText(refs.actionLabel, 'Recruit');
        setText(refs.cost, formatNumber(cost, { notation: c.settings.notation }));
        refs.action.disabled = !unlocked || !affordable;
        setClass(refs.action, 'companion-action--ready', unlocked && affordable);
      }
    }
  }
}
