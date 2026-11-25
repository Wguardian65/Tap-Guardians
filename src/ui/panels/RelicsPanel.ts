import { BALANCE } from '../../config/balance';
import { RELICS, type RelicDef } from '../../content/relics';
import { formatBonus, STAT_INFO } from '../../content/stats';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';

interface RelicRefs {
  card: El;
  btn: HTMLButtonElement;
  actionLabel: El;
  level: El;
  effect: El;
  cost: El;
}

/** Ancient Shards, the Rebirth card and the relic collection. Relics are bought with shards and keep their levels through Rebirth. */
export class RelicsPanel {
  readonly el: El;
  private controller: GameController;
  private shards: El;
  private rebirthSummary: El;
  private rebirthBtn: HTMLButtonElement;
  private relicRefs = new Map<string, RelicRefs>();

  constructor(controller: GameController, onRebirth: () => void) {
    this.controller = controller;
    this.shards = h('span', { class: 'shard-count', 'data-testid': 'shard-count' });
    this.rebirthSummary = h('p', { class: 'rebirth-summary', 'data-testid': 'rebirth-summary' });
    this.rebirthBtn = h('button', { class: 'buy-btn rebirth-btn', type: 'button', 'data-testid': 'rebirth-button' }, ['Rebirth']);
    this.rebirthBtn.addEventListener('click', onRebirth);

    const list = h('div', { class: 'relic-list' });
    for (const def of RELICS) {
      const refs = this.buildRelic(def);
      this.relicRefs.set(def.id, refs);
      list.append(refs.card);
    }
    list.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-relic]');
      if (!btn || btn.disabled) return;
      this.controller.upgradeRelic(btn.dataset.relic!);
    });

    this.el = h('div', { class: 'relics-panel', 'data-testid': 'relics-panel' }, [
      h('section', { class: 'rebirth-card', 'data-testid': 'rebirth-card' }, [
        h('div', { class: 'rebirth-head' }, [h('h3', {}, ['Ascension']), h('span', { class: 'shard-pill' }, [this.shards, ' shards'])]),
        this.rebirthSummary,
        h('div', { class: 'rebirth-actions' }, [this.rebirthBtn]),
      ]),
      list,
    ]);
  }

  private buildRelic(def: RelicDef): RelicRefs {
    const level = h('span', { class: 'node-level', 'data-testid': `relic-level-${def.id}` });
    const effect = h('span', { class: 'node-effect' });
    const cost = h('span', { class: 'buy-cost' });
    const actionLabel = h('span', { class: 'companion-action-label' }, ['Unlock']);
    const btn = h('button', { class: 'relic-action', type: 'button', 'data-relic': def.id, 'data-testid': `relic-action-${def.id}` }, [
      actionLabel,
      h('span', { class: 'companion-cost' }, [cost]),
    ]);
    const card = h('article', { class: 'relic-card', style: `--badge: ${def.color}`, 'data-relic-card': def.id }, [
      h('div', { class: 'relic-gem', 'aria-hidden': 'true' }),
      h('div', { class: 'relic-body' }, [
        h('div', { class: 'companion-head' }, [h('h3', {}, [def.name]), level]),
        h('p', { class: 'companion-lore' }, [def.lore]),
        effect,
      ]),
      btn,
    ]);
    return { card, btn, actionLabel, level, effect, cost };
  }

  update(): void {
    const c = this.controller;
    const s = c.sim.state;
    const notation = c.settings.notation;
    const preview = c.sim.rebirthPreview();
    setText(this.shards, formatNumber(s.shards, { notation }));

    if (preview.allowed) {
      setText(
        this.rebirthSummary,
        `Reset stage, gold, Guardian level and companions to earn ${formatNumber(preview.shards, { notation })} Ancient Shards and ${preview.skillPoints} skill points. Push to a higher stage first for more of both. Relics, familiars, the skill tree and equipment are kept.`,
      );
    } else {
      setText(this.rebirthSummary, `Reach stage ${BALANCE.rebirth.stage} to Rebirth for Ancient Shards and skill points. You are on stage ${s.stage}. Rebirths so far: ${s.rebirths}.`);
    }
    this.rebirthBtn.disabled = !preview.allowed;
    setClass(this.rebirthBtn, 'buy-btn--ready', preview.allowed);

    for (const def of RELICS) {
      const refs = this.relicRefs.get(def.id);
      if (!refs) continue;
      const level = c.sim.relicLevel(def.id);
      const maxed = level >= def.maxLevel;
      const cost = c.sim.relicCost(def);
      const affordable = s.shards.gte(cost);
      setClass(refs.card, 'relic-card--owned', level > 0);
      setClass(refs.card, 'relic-card--maxed', maxed);
      setText(refs.level, level > 0 ? `Lv ${level} / ${def.maxLevel}` : 'Undiscovered');
      setText(
        refs.effect,
        level > 0
          ? `${formatBonus(def.stat, def.perLevel * level)} ${STAT_INFO[def.stat].label}`
          : `${formatBonus(def.stat, def.perLevel)} ${STAT_INFO[def.stat].label} per level`,
      );
      setText(refs.actionLabel, maxed ? 'Mastered' : level > 0 ? `Upgrade to ${level + 1}` : 'Unlock');
      setText(refs.cost, maxed ? '—' : `${formatNumber(cost, { notation })} shards`);
      refs.btn.disabled = maxed || !affordable;
      setClass(refs.btn, 'companion-action--ready', !maxed && affordable);
    }
  }
}
