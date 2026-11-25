import { BALANCE } from '../../config/balance';
import { nodesForPath, pathNodeCost, PATHS, PATH_NODES, type PathNodeDef } from '../../content/paths';
import { formatBonus, STAT_INFO } from '../../content/stats';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';

interface NodeRefs {
  btn: HTMLButtonElement;
  level: El;
  hint: El;
}

/** The Rebirth skill tree: permanent bonuses bought with skill points that Rebirths grant. Nodes are built once; state changes only toggle classes and text. */
export class PathsPanel {
  readonly el: El;
  private nodes = new Map<string, NodeRefs>();
  private summary: El;
  private lockedCard: El;
  private tree: El;
  private controller: GameController;

  constructor(controller: GameController) {
    this.controller = controller;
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
      return h('section', { class: 'path-section', style: `--path: ${path.color}`, 'data-path': path.id }, [
        h('h3', {}, [path.name]),
        h('p', { class: 'path-focus' }, [path.focus]),
        grid,
      ]);
    });

    this.tree.append(h('div', { class: 'skill-head' }, [this.summary]), ...sections);
    this.el = h('div', { class: 'paths-panel', 'data-testid': 'paths-panel' }, [this.lockedCard, this.tree]);
    this.el.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-node]');
      if (!btn || btn.disabled) return;
      this.controller.upgradePathNode(btn.dataset.node!);
    });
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
    const treeOpen = s.rebirths > 0;
    this.lockedCard.hidden = treeOpen;
    this.tree.hidden = !treeOpen;
    if (!treeOpen) {
      const preview = c.sim.rebirthPreview();
      this.lockedCard.replaceChildren(
        h('h3', {}, ['Rebirth Skill Tree']),
        h('p', {}, [`Your first Rebirth unlocks a skill tree of permanent bonuses that you keep through every Rebirth. Reach stage ${BALANCE.rebirth.stage} to Rebirth. You are on stage ${s.stage}.`]),
        h('p', {}, [`A Rebirth grants ${sp.rebirthBase} skill points, plus more for every stage you push past stage ${BALANCE.rebirth.stage}. Upgrades are expensive, so every run goes further than the last.`]),
        h('p', { class: 'tree-locked-now' }, [preview.allowed ? `Rebirth now for ${preview.skillPoints} skill points.` : 'Keep climbing.']),
      );
      return;
    }

    const available = c.sim.skillPointsAvailable;
    const next = c.sim.rebirthPreview();
    setText(
      this.summary,
      `${available} skill point${available === 1 ? '' : 's'} available. Bonuses are permanent. ` +
        (next.allowed
          ? `Rebirth now for +${next.skillPoints} points, or push deeper for more.`
          : `Rebirth at stage ${BALANCE.rebirth.stage} or later: ${sp.rebirthBase} points at stage ${BALANCE.rebirth.stage}, more for every stage past it.`),
    );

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
      setText(refs.level, maxed ? `Lv ${level} / ${node.maxLevel}` : `Lv ${level} / ${node.maxLevel} · ${cost} SP`);

      let hint = '';
      if (maxed) hint = 'Mastered';
      else if (rebirthLocked) hint = `Requires ${node.rebirths} Rebirths`;
      else if (!prereqsMet) hint = `Requires ${missing.join(', ')}`;
      else if (!affordable) hint = `Need ${cost - available} more`;
      else if (level > 0) hint = `Now ${formatBonus(node.stat, node.perLevel * level)}`;
      setText(refs.hint, hint);
    }
  }
}
