import { nodesForPath, PATHS, PATH_NODES, type PathNodeDef } from '../../content/paths';
import { formatBonus, STAT_INFO } from '../../content/stats';
import type { GameController } from '../../game/GameController';
import { h, setClass, setText, type El } from '../dom';

interface NodeRefs {
  btn: HTMLButtonElement;
  level: El;
  hint: El;
}

/** Guardian Paths skill trees. Nodes are built once; state changes only toggle classes and text. */
export class PathsPanel {
  readonly el: El;
  private nodes = new Map<string, NodeRefs>();
  private summary: El;
  private controller: GameController;

  constructor(controller: GameController) {
    this.controller = controller;
    this.summary = h('p', { class: 'panel-intro', 'data-testid': 'skill-summary' });
    const reset = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'reset-paths' }, ['Reset paths']);
    reset.addEventListener('click', () => this.controller.resetPaths());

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

    this.el = h('div', { class: 'paths-panel', 'data-testid': 'paths-panel' }, [
      h('div', { class: 'skill-head' }, [this.summary, reset]),
      ...sections,
    ]);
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
      h('span', { class: 'node-effect' }, [`${formatBonus(node.stat, node.perLevel)} ${STAT_INFO[node.stat].label}`]),
      level,
      hint,
    ]);
    return { btn, level, hint };
  }

  update(): void {
    const c = this.controller;
    const s = c.sim.state;
    const available = c.sim.skillPointsAvailable;
    setText(
      this.summary,
      `${available} skill point${available === 1 ? '' : 's'} available. Earn one every ${c.sim.cfg.skillPoints.everyStages} stages and ${c.sim.cfg.skillPoints.rebirthBonus} per Rebirth.`,
    );

    for (const node of PATH_NODES) {
      const refs = this.nodes.get(node.id);
      if (!refs) continue;
      const level = s.paths[node.id] ?? 0;
      const maxed = level >= node.maxLevel;
      const rebirthLocked = s.rebirths < node.rebirths;
      const missing = node.requires.filter((r) => (s.paths[r] ?? 0) <= 0).map((r) => PATH_NODES.find((n) => n.id === r)?.name ?? r);
      const prereqsMet = missing.length === 0;
      const affordable = available >= node.cost;
      const unlocked = !maxed && !rebirthLocked && prereqsMet;

      setClass(refs.btn, 'path-node--owned', level > 0);
      setClass(refs.btn, 'path-node--maxed', maxed);
      setClass(refs.btn, 'path-node--locked', !unlocked);
      setClass(refs.btn, 'path-node--ready', unlocked && affordable);
      refs.btn.disabled = !unlocked || !affordable;
      setText(refs.level, `Lv ${level} / ${node.maxLevel} · ${node.cost} SP`);

      let hint = '';
      if (maxed) hint = 'Mastered';
      else if (rebirthLocked) hint = `Requires ${node.rebirths} Rebirth${node.rebirths === 1 ? '' : 's'}`;
      else if (!prereqsMet) hint = `Requires ${missing.join(', ')}`;
      else if (!affordable) hint = 'Not enough skill points';
      setText(refs.hint, hint);
    }
  }
}
