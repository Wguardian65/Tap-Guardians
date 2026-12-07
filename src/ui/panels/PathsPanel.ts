import { BALANCE } from '../../config/balance';
import { nodesForPath, pathNodeCost, PATHS, PATH_NODES, type PathNodeDef } from '../../content/paths';
import { formatBonus, STAT_INFO } from '../../content/stats';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';

interface NodeRefs {
  btn: HTMLButtonElement;
  level: El;
  hint: El;
}

/** Rebirth and its skill tree: permanent bonuses bought with skill points that Rebirths grant. Nodes are built once; state changes only toggle classes and text. */
export class PathsPanel {
  readonly el: El;
  private nodes = new Map<string, NodeRefs>();
  private summary: El;
  private lockedCard: El;
  private tree: El;
  private rebirthSummary: El;
  private rebirthCount: El;
  private rebirthBtn: HTMLButtonElement;
  private pathTabs = new Map<string, HTMLButtonElement>();
  private pathSections = new Map<string, El>();
  private controller: GameController;

  constructor(controller: GameController, onRebirth: () => void) {
    this.controller = controller;
    this.rebirthSummary = h('p', { class: 'rebirth-summary', 'data-testid': 'rebirth-summary' });
    this.rebirthCount = h('span', { class: 'shard-count', 'data-testid': 'rebirth-count' });
    this.rebirthBtn = h('button', { class: 'buy-btn rebirth-btn', type: 'button', 'data-testid': 'rebirth-button' }, ['Rebirth']);
    this.rebirthBtn.addEventListener('click', onRebirth);
    const rebirthCard = h('section', { class: 'rebirth-card', 'data-testid': 'rebirth-card' }, [
      h('div', { class: 'rebirth-head' }, [h('h3', {}, ['Rebirth']), h('span', { class: 'shard-pill' }, [this.rebirthCount])]),
      this.rebirthSummary,
      h('div', { class: 'rebirth-actions' }, [this.rebirthBtn]),
    ]);
    this.summary = h('p', { class: 'panel-intro', 'data-testid': 'skill-summary' });
    this.lockedCard = h('section', { class: 'tree-locked', 'data-testid': 'tree-locked' });
    this.tree = h('div', { class: 'tree-body', 'data-testid': 'tree-body' });

    const sections = PATHS.map((path) => {
      const grid = h('div', { class: 'path-grid' });
      for (const node of nodesForPath(path.id)) {
        const refs = this.buildNode(node);
        this.nodes.set(node.id, refs);
        grid.append(refs.btn);
      }
      const section = h('section', { class: 'path-section', style: `--path: ${path.color}`, 'data-path': path.id }, [
        h('h3', {}, [path.name]),
        h('p', { class: 'path-focus' }, [path.focus]),
        grid,
      ]);
      this.pathSections.set(path.id, section);
      return section;
    });

    const chips = h('div', { class: 'path-tabs', role: 'tablist', 'aria-label': 'Skill paths' });
    for (const path of PATHS) {
      const chip = h('button', { class: 'path-tab', type: 'button', role: 'tab', 'data-path-tab': path.id, 'data-testid': `path-tab-${path.id}`, style: `--path: ${path.color}` }, [
        path.name.replace(/^The /, ''),
      ]) as HTMLButtonElement;
      this.pathTabs.set(path.id, chip);
      chips.append(chip);
    }
    this.showPath(PATHS[0].id);

    this.tree.append(h('div', { class: 'skill-head' }, [this.summary]), chips, ...sections);
    this.el = h('div', { class: 'paths-panel', 'data-testid': 'paths-panel' }, [rebirthCard, this.lockedCard, this.tree]);
    this.el.addEventListener('click', (e) => {
      const chip = (e.target as El).closest<HTMLButtonElement>('button[data-path-tab]');
      if (chip) {
        this.showPath(chip.dataset.pathTab!);
        return;
      }
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-node]');
      if (!btn || btn.disabled) return;
      this.controller.upgradePathNode(btn.dataset.node!);
    });
  }

  private showPath(id: string): void {
    for (const [pathId, section] of this.pathSections) section.hidden = pathId !== id;
    for (const [pathId, chip] of this.pathTabs) {
      chip.setAttribute('aria-selected', String(pathId === id));
      setClass(chip, 'path-tab--active', pathId === id);
    }
  }

  /** The short line shown in the screen header. */
  headline(): string {
    const s = this.controller.sim.state;
    if (s.rebirths === 0) return this.controller.sim.rebirthPreview().allowed ? 'Rebirth ready' : '';
    return `${this.controller.sim.skillPointsAvailable} skill points`;
  }

  private buildNode(node: PathNodeDef): NodeRefs {
    const level = h('span', { class: 'node-level' });
    const hint = h('span', { class: 'node-hint' });
    const btn = h('button', { class: 'path-node', type: 'button', 'data-node': node.id, 'data-testid': `node-${node.id}` }, [
      h('span', { class: 'node-name' }, [node.name]),
      h('span', { class: 'node-effect' }, [`${formatBonus(node.stat, node.perLevel)} ${STAT_INFO[node.stat].label} per level`]),
      level,
      hint,
    ]);
    return { btn, level, hint };
  }

  update(): void {
    const c = this.controller;
    const s = c.sim.state;
    const sp = c.sim.cfg.skillPoints;
    const preview = c.sim.rebirthPreview();
    const notation = c.settings.notation;
    setText(this.rebirthCount, `${formatNumber(s.rebirths, { notation })} ${s.rebirths === 1 ? 'Rebirth' : 'Rebirths'}`);
    if (preview.allowed) {
      const extra = preview.startStage > 1 ? ` You restart on stage ${preview.startStage} with a head start of gold.` : '';
      setText(
        this.rebirthSummary,
        `Reset stage, gold, Guardian level and companions to earn ${preview.skillPoints} skill points. Push to a higher stage first for more. Equipment, inventory and keys are lost. Skill points, the skill tree, Realm Crystals and cosmetics are kept.${extra}`,
      );
    } else {
      setText(
        this.rebirthSummary,
        `Defeat the Realm Guardian on stage ${preview.requiredStage} to Rebirth for skill points. Each Rebirth raises the gate by ${BALANCE.rebirth.stage} stages. You are on stage ${s.stage}.`,
      );
    }
    this.rebirthBtn.disabled = !preview.allowed;
    setClass(this.rebirthBtn, 'buy-btn--ready', preview.allowed);

    const treeOpen = s.rebirths > 0;
    this.lockedCard.hidden = treeOpen;
    this.tree.hidden = !treeOpen;
    if (!treeOpen) {
      this.lockedCard.replaceChildren(
        h('h3', {}, ['Rebirth Skill Tree']),
        h('p', {}, [`Your first Rebirth unlocks a skill tree of permanent bonuses that you keep through every Rebirth. Defeat the Realm Guardian on stage ${preview.requiredStage} to Rebirth. You are on stage ${s.stage}.`]),
        h('p', {}, [`A Rebirth grants ${sp.rebirthBase} skill points at the gate, plus a little more for each stage past it. Skill trees are deep — expect many Rebirths to finish them. After each Rebirth the next gate is ${BALANCE.rebirth.stage} stages higher.`]),
        h('p', { class: 'tree-locked-now' }, [preview.allowed ? `Rebirth now for ${preview.skillPoints} skill points.` : 'Keep climbing.']),
      );
      return;
    }

    const available = c.sim.skillPointsAvailable;
    setText(
      this.summary,
      `${available} skill point${available === 1 ? '' : 's'} available. Bonuses are permanent. ` +
        (preview.allowed
          ? `Rebirth now for +${preview.skillPoints} points, or push deeper for more.`
          : `Defeat the Realm Guardian on stage ${preview.requiredStage} to Rebirth: ${sp.rebirthBase} points at the gate, more for every stage past it.`),
    );

    const readyPaths = new Set<string>();
    for (const node of PATH_NODES) {
      const refs = this.nodes.get(node.id);
      if (!refs) continue;
      const level = s.paths[node.id] ?? 0;
      const maxed = level >= node.maxLevel;
      const cost = maxed ? 0 : pathNodeCost(node, level);
      const rebirthLocked = s.rebirths < node.rebirths;
      const missing = node.requires.filter((r) => (s.paths[r] ?? 0) <= 0).map((r) => PATH_NODES.find((n) => n.id === r)?.name ?? r);
      const prereqsMet = missing.length === 0;
      const affordable = available >= cost;
      const unlocked = !maxed && !rebirthLocked && prereqsMet;

      setClass(refs.btn, 'path-node--owned', level > 0);
      setClass(refs.btn, 'path-node--maxed', maxed);
      setClass(refs.btn, 'path-node--locked', !unlocked);
      setClass(refs.btn, 'path-node--ready', unlocked && affordable);
      refs.btn.disabled = !unlocked || !affordable;
      if (unlocked && affordable) readyPaths.add(node.path);
      setText(refs.level, maxed ? `Lv ${level} / ${node.maxLevel}` : `Lv ${level} / ${node.maxLevel} · ${cost} SP`);

      let hint = '';
      if (maxed) hint = 'Mastered';
      else if (rebirthLocked) hint = `Requires ${node.rebirths} Rebirths`;
      else if (!prereqsMet) hint = `Requires ${missing.join(', ')}`;
      else if (!affordable) hint = `Need ${cost - available} more`;
      else if (level > 0) hint = `Now ${formatBonus(node.stat, node.perLevel * level)}`;
      setText(refs.hint, hint);
    }
    for (const [id, chip] of this.pathTabs) setClass(chip, 'path-tab--ready', readyPaths.has(id));
  }
}
