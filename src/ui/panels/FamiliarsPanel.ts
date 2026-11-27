import { FAMILIARS, familiarPortraitUrl, type FamiliarDef } from '../../content/familiars';
import { formatBonus, STAT_INFO } from '../../content/stats';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { effectiveLevel } from '../../systems/progression';
import { BALANCE } from '../../config/balance';
import { h, setClass, setText, type El } from '../dom';

interface CardRefs {
  root: El;
  level: El;
  active: El;
  passive: El;
  action: HTMLButtonElement;
  status: El;
}

/** Hatch eggs and equip familiars. Cards are built once and updated in place. */
export class FamiliarsPanel {
  readonly el: El;
  private cards = new Map<string, CardRefs>();
  private summary: El;
  private slots: El;
  private eggs: El;
  private hatch: HTMLButtonElement;
  private controller: GameController;

  constructor(controller: GameController) {
    this.controller = controller;
    this.summary = h('p', { class: 'panel-intro', 'data-testid': 'familiar-summary' });
    this.slots = h('p', { class: 'familiar-slots', 'data-testid': 'familiar-slots' });
    this.eggs = h('span', { class: 'egg-count', 'data-testid': 'egg-count' });
    this.hatch = h('button', { class: 'buy-btn', type: 'button', 'data-testid': 'hatch-egg' }, ['Hatch an egg']);
    this.hatch.addEventListener('click', () => {
      if (!this.controller.hatchEgg()) this.hatch.classList.add('shake');
      window.setTimeout(() => this.hatch.classList.remove('shake'), 300);
    });
    const list = h('div', { class: 'companion-list' });
    for (const def of FAMILIARS) {
      const card = this.buildCard(def);
      this.cards.set(def.id, card);
      list.append(card.root);
    }
    list.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-familiar]');
      if (!btn || btn.disabled) return;
      const id = btn.dataset.familiar!;
      if (this.controller.sim.state.equippedFamiliars.includes(id)) this.controller.unequipFamiliar(id);
      else this.controller.equipFamiliar(id);
    });
    this.el = h('div', { class: 'familiars-panel', 'data-testid': 'familiars-panel' }, [
      this.summary,
      this.slots,
      h('div', { class: 'egg-row' }, [h('span', { class: 'egg-label' }, ['Boss eggs']), this.eggs, this.hatch]),
      list,
    ]);
  }

  private buildCard(def: FamiliarDef): CardRefs {
    const level = h('span', { class: 'companion-level', 'data-testid': `familiar-level-${def.id}` });
    const active = h('span', { class: 'companion-dps' });
    const passive = h('span', { class: 'companion-passive' });
    const status = h('p', { class: 'companion-lock' });
    const action = h('button', { class: 'companion-action', type: 'button', 'data-familiar': def.id, 'data-testid': `familiar-action-${def.id}` }, ['Equip']);
    const root = h('article', { class: 'companion-card familiar-card', 'data-familiar-card': def.id }, [
      this.portrait(def),
      h('div', { class: 'companion-body' }, [
        h('div', { class: 'companion-head' }, [h('h3', {}, [def.name])]),
        h('p', { class: 'familiar-perk' }, [`${def.perk} · ${STAT_INFO[def.activeStat].label}`]),
        h('p', { class: 'companion-lore' }, [def.lore]),
        h('dl', { class: 'companion-stats' }, [
          h('dt', {}, ['Level']),
          h('dd', {}, [level]),
          h('dt', {}, ['Special']),
          h('dd', {}, [active]),
          h('dt', {}, ['Owned']),
          h('dd', {}, [passive]),
        ]),
        status,
      ]),
      action,
    ]);
    return { root, level, active, passive, action, status };
  }

  /** The rig's look as a card portrait, with a letter badge kept underneath in case the file is missing. */
  private portrait(def: FamiliarDef): El {
    const img = h('img', { class: 'companion-portrait', src: familiarPortraitUrl(def.id), alt: '', loading: 'lazy', draggable: 'false' });
    img.addEventListener('error', () => img.remove());
    return h('div', { class: 'companion-badge', style: `--badge: ${def.art.palette.accent}`, 'aria-hidden': 'true' }, [def.name.charAt(0), img]);
  }

  update(): void {
    const c = this.controller;
    const s = c.sim.state;
    const owned = Object.keys(s.familiars).length;
    const maxSlots = BALANCE.familiars.slots;
    setText(this.summary, `${owned} of ${FAMILIARS.length} familiars bonded. Equipped familiars take turns striking and grant their special bonus; every owned familiar also adds a small passive bonus.`);
    const used = s.equippedFamiliars.length;
    const names = s.equippedFamiliars.map((id) => FAMILIARS.find((f) => f.id === id)?.name ?? id);
    setText(this.slots, `Battle slots ${used} / ${maxSlots}${names.length ? ` · ${names.join(', ')}` : ' · none equipped'}`);
    setClass(this.slots, 'familiar-slots--full', used >= maxSlots);
    setText(this.eggs, String(s.eggs));
    this.hatch.disabled = s.eggs <= 0;
    setClass(this.hatch, 'buy-btn--ready', s.eggs > 0);
    const strike = c.sim.familiarDps;
    const full = s.equippedFamiliars.length >= maxSlots;

    for (const def of FAMILIARS) {
      const refs = this.cards.get(def.id);
      if (!refs) continue;
      const level = s.familiars[def.id] ?? 0;
      const isOwned = level > 0;
      const isEquipped = s.equippedFamiliars.includes(def.id);
      const every = BALANCE.familiars.milestoneEvery;
      setClass(refs.root, 'companion-card--recruited', isOwned);
      setClass(refs.root, 'companion-card--locked', !isOwned);
      setClass(refs.root, 'familiar-card--equipped', isEquipped);
      setText(refs.level, isOwned ? `${level} / ${BALANCE.familiars.maxLevel}` : '—');
      setText(
        refs.active,
        isOwned
          ? `${formatBonus(def.activeStat, def.activePerLevel * effectiveLevel(level, every))} ${STAT_INFO[def.activeStat].label}${isEquipped ? '' : ' (when equipped)'}`
          : `${formatBonus(def.activeStat, def.activePerLevel)} ${STAT_INFO[def.activeStat].label} per level`,
      );
      setText(
        refs.passive,
        isOwned
          ? `${formatBonus(def.passiveStat, def.passivePerLevel * effectiveLevel(level, every))} ${STAT_INFO[def.passiveStat].label}`
          : `${formatBonus(def.passiveStat, def.passivePerLevel)} ${STAT_INFO[def.passiveStat].label} per level`,
      );
      const blocked = isOwned && !isEquipped && full;
      setText(refs.status, isOwned ? (isEquipped ? `Equipped · all equipped familiars deal ${formatNumber(strike, { notation: c.settings.notation })} damage per second` : blocked ? `All ${maxSlots} slots are in use. Unequip a familiar to bring this one out.` : '') : 'Hatch from a boss egg to bond.');
      refs.action.disabled = !isOwned || blocked;
      setText(refs.action, isEquipped ? 'Unequip' : blocked ? 'Slots full' : 'Equip');
      setClass(refs.action, 'companion-action--ready', isOwned && !isEquipped && !blocked);
    }
  }
}
