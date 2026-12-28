import { BALANCE } from '../../config/balance';
import { CONSTELLATIONS, constellationCost, constellationValue } from '../../content/ascension';
import { nodesForPath, pathNodeCost, PATHS, PATH_NODES, type PathDef, type PathId, type PathNodeDef } from '../../content/paths';
import { formatBonus, STAT_INFO, type StatKey } from '../../content/stats';
import { formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { h, icon, setClass, setText, type El } from '../dom';
import { artOrSvg, fillArtSlot, fillArtSlotChain, loadPaintedArt, onPaintedArtReady, paintedUrl } from '../paintedArt';
import { PATH_EMBLEM, STAR_SVG, STAT_GLYPH } from '../skillIcons';

/** Where each of a path's nine nodes sits on its tree (shares of the tree's width and height), and its tier name. */
const SEATS: { x: number; y: number; tier: string }[] = [
  { x: 50, y: 8, tier: 'Root' },
  { x: 23, y: 23, tier: 'Branch' },
  { x: 77, y: 23, tier: 'Branch' },
  { x: 23, y: 39, tier: 'Advanced' },
  { x: 77, y: 39, tier: 'Advanced' },
  { x: 50, y: 55, tier: 'Keystone' },
  { x: 50, y: 71, tier: 'Exalted' },
  { x: 50, y: 87, tier: 'Sovereign' },
  { x: 82, y: 71, tier: 'Ascendant' },
];

interface NodeRefs {
  btn: HTMLButtonElement;
  level: El;
  def: PathNodeDef;
}

interface NodeState {
  level: number;
  maxed: boolean;
  cost: number;
  rebirthLocked: boolean;
  ascensionLocked: boolean;
  missing: string[];
  open: boolean;
  affordable: boolean;
}

/**
 * Rebirth and the skill tree. A Rebirth hero card (progress to the gate, the reward, what is kept and what resets),
 * then, after the first Rebirth, the skill point hero, six path cards and one drawn tree per path: tap a node to see
 * it in the detail card and learn it there (one level, or as many as the points allow). Structure is built once;
 * `update` only changes text, classes and custom properties.
 */
export class PathsPanel {
  readonly el: El;
  private readonly controller: GameController;
  private readonly nodes = new Map<string, NodeRefs>();
  private readonly edges: { el: SVGElement; from: string; to: string }[] = [];
  private readonly pathCards = new Map<PathId, { btn: HTMLButtonElement; meta: El; bar: El }>();
  private readonly pathSections = new Map<PathId, El>();
  private selectedPath: PathId = PATHS[0].id;
  private selectedNode: string = `${PATHS[0].id}-0`;
  /** The skill card only shows after a skill is tapped, and closes again with its close button or a tap elsewhere. */
  private detailOpen = false;
  private showBonuses = false;

  // Rebirth card
  private readonly rebirthCount: El;
  private readonly rebirthSummary: El;
  private readonly rebirthBtn: HTMLButtonElement;
  private readonly gateRing: El;
  private readonly gateCore: El;
  private readonly gateText: El;
  private readonly gateSub: El;
  private readonly rewardPoints: El;
  private readonly rewardStart: El;
  // Ascension card
  private readonly ascCard: El;
  private readonly ascCount: El;
  private readonly ascStars: El;
  private readonly ascSummary: El;
  private readonly ascBtn: HTMLButtonElement;
  private readonly ascList: El;
  private readonly constRows = new Map<string, { btn: HTMLButtonElement; level: El; value: El }>();
  /** The Ascend button asks for a second tap within a few seconds. */
  private ascArmedUntil = 0;
  // Tree
  private readonly lockedCard: El;
  private readonly tree: El;
  private readonly treeBoxes = new Map<PathId, El>();
  private readonly spCount: El;
  private readonly spSub: El;
  private readonly summary: El;
  private readonly bonusBtn: HTMLButtonElement;
  private readonly bonusList: El;
  // Detail card — pinned to the Skills screen shell (outside the scroll) by GameUI.
  readonly detail: El;
  private readonly dIcon: El;
  private readonly dName: El;
  private readonly dTier: El;
  private readonly dEffect: El;
  private readonly dNow: El;
  private readonly dNext: El;
  private readonly dNote: El;
  private readonly dRing: El;
  private readonly learnBtn: HTMLButtonElement;
  private readonly maxBtn: HTMLButtonElement;

  constructor(controller: GameController, onRebirth: () => void) {
    this.controller = controller;

    // ------------------------------------------------------------ Rebirth hero
    this.rebirthCount = h('span', { class: 'rb-count', 'data-testid': 'rebirth-count' });
    this.rebirthSummary = h('p', { class: 'rb-summary', 'data-testid': 'rebirth-summary' });
    this.rebirthBtn = h('button', { class: 'buy-btn rebirth-btn', type: 'button', 'data-testid': 'rebirth-button' }, ['Rebirth']) as HTMLButtonElement;
    this.rebirthBtn.addEventListener('click', onRebirth);
    this.gateText = h('b', { class: 'rb-gate-num' });
    this.gateSub = h('span', { class: 'rb-gate-sub' });
    this.gateCore = h('div', { class: 'rb-gate-core' }, [this.gateText, this.gateSub]);
    this.gateRing = h('div', { class: 'rb-gate', 'aria-hidden': 'true' }, [this.gateCore]);
    void loadPaintedArt();
    onPaintedArtReady(() => this.refreshPainted());
    this.rewardPoints = h('span', { class: 'rb-chip rb-chip--sp' });
    this.rewardStart = h('span', { class: 'rb-chip' });
    const keeps = h('div', { class: 'rb-rules' }, [
      h('div', { class: 'rb-rule rb-rule--keep' }, [h('b', {}, ['Kept']), h('span', {}, ['Skill points and skills · Realm Crystals · cosmetics · best stage, titles and records'])]),
      h('div', { class: 'rb-rule rb-rule--lose' }, [h('b', {}, ['Reset']), h('span', {}, ['Stage · gold · Guardian level · companions · abilities and mana · equipment, inventory and keys'])]),
    ]);
    const rebirthCard = h('section', { class: 'rb-card', 'data-testid': 'rebirth-card' }, [
      h('div', { class: 'rb-top' }, [
        this.gateRing,
        h('div', { class: 'rb-head' }, [h('div', { class: 'rb-title' }, [h('h3', {}, ['Rebirth']), this.rebirthCount]), this.rebirthSummary, h('div', { class: 'rb-chips' }, [this.rewardPoints, this.rewardStart])]),
      ]),
      keeps,
      h('div', { class: 'rb-actions' }, [this.rebirthBtn]),
    ]);

    // ------------------------------------------------------------ Ascension
    this.ascCount = h('span', { class: 'rb-count', 'data-testid': 'ascension-count' });
    this.ascStars = h('span', { class: 'asc-stars', 'data-testid': 'ascension-stars' });
    this.ascSummary = h('p', { class: 'rb-summary', 'data-testid': 'ascension-summary' });
    this.ascBtn = h('button', { class: 'buy-btn asc-btn', type: 'button', 'data-testid': 'ascend-button' }, ['Ascend']) as HTMLButtonElement;
    this.ascBtn.addEventListener('click', () => {
      const now = Date.now();
      if (now > this.ascArmedUntil) {
        this.ascArmedUntil = now + 4000;
        this.update();
        window.setTimeout(() => this.update(), 4100);
        return;
      }
      this.ascArmedUntil = 0;
      if (this.controller.ascend()) {
        this.detailOpen = false;
      }
      this.update();
    });
    this.ascList = h('div', { class: 'asc-list', 'data-testid': 'constellations' });
    for (const def of CONSTELLATIONS) {
      const level = h('span', { class: 'asc-level' });
      const value = h('span', { class: 'asc-value' });
      const btn = h('button', { class: 'buy-btn asc-buy', type: 'button', 'data-testid': `constellation-${def.id}` }) as HTMLButtonElement;
      btn.addEventListener('click', () => {
        this.controller.buyConstellation(def.id);
        this.update();
      });
      const star = h('span', { class: 'asc-glyph', 'aria-hidden': 'true' });
      const paint = (): void => fillArtSlot(star, 'skills/ascension', def.id, STAR_SVG);
      paint();
      onPaintedArtReady(paint);
      this.ascList.append(
        h('div', { class: 'asc-row' }, [star, h('div', { class: 'asc-info' }, [h('b', {}, [def.name, ' ', level]), h('span', {}, [def.description]), value]), btn]),
      );
      this.constRows.set(def.id, { btn, level, value });
    }
    this.ascCard = h('section', { class: 'rb-card asc-card', 'data-testid': 'ascension-card' }, [
      h('div', { class: 'rb-head' }, [h('div', { class: 'rb-title' }, [h('h3', {}, ['Ascension']), this.ascCount]), this.ascSummary]),
      h('div', { class: 'rb-rules' }, [
        h('div', { class: 'rb-rule rb-rule--keep' }, [h('b', {}, ['Kept']), h('span', {}, ['Stars and Constellations · Realm Crystals · cosmetics and titles · Tower floors · Rift profile · Raid Medals · best stage and records'])]),
        h('div', { class: 'rb-rule rb-rule--lose' }, [h('b', {}, ['Reset']), h('span', {}, ['Everything a Rebirth resets, plus your Rebirths, skill points and every learned skill'])]),
      ]),
      h('div', { class: 'rb-actions' }, [this.ascBtn]),
      h('div', { class: 'asc-head' }, [h('h4', {}, ['Constellations']), this.ascStars]),
      this.ascList,
    ]);

    // ------------------------------------------------------------ Locked tree
    this.lockedCard = h('section', { class: 'sk-locked', 'data-testid': 'tree-locked' });

    // ------------------------------------------------------------ Skill point hero and bonuses
    this.spCount = h('b', { class: 'sk-sp-num', 'data-testid': 'skill-points' });
    this.spSub = h('span', { class: 'sk-sp-sub' });
    this.summary = h('p', { class: 'sk-summary', 'data-testid': 'skill-summary' });
    this.bonusBtn = h('button', { class: 'sk-bonus-btn', type: 'button', 'aria-expanded': 'false', 'data-testid': 'skill-bonuses-toggle' }, ['Tree bonuses']) as HTMLButtonElement;
    this.bonusList = h('div', { class: 'sk-bonuses', hidden: '', 'data-testid': 'skill-bonuses' });
    this.bonusBtn.addEventListener('click', () => {
      this.showBonuses = !this.showBonuses;
      this.update();
    });
    const spHero = h('section', { class: 'sk-hero' }, [
      h('div', { class: 'sk-sp' }, [h('span', { class: 'sk-sp-icon' }, [icon('skillPoint', 'icon')]), h('div', {}, [this.spCount, this.spSub])]),
      this.bonusBtn,
      this.summary,
      this.bonusList,
    ]);

    // ------------------------------------------------------------ Path cards
    const cards = h('div', { class: 'sk-paths', role: 'tablist', 'aria-label': 'Skill paths' });
    for (const path of PATHS) {
      const meta = h('span', { class: 'sk-path-meta' });
      const bar = h('span', { class: 'sk-path-bar' }, [h('span')]);
      const btn = h('button', { class: 'sk-path', type: 'button', role: 'tab', 'data-path-tab': path.id, 'data-testid': `path-tab-${path.id}`, style: `--path: ${path.color}` }, [
        artOrSvg('skills/paths', path.id, PATH_EMBLEM[path.id], 'sk-path-emblem'),
        h('span', { class: 'sk-path-name' }, [path.name.replace(/^The /, '')]),
        meta,
        bar,
        h('span', { class: 'sk-path-dot', 'aria-hidden': 'true' }),
      ]) as HTMLButtonElement;
      this.pathCards.set(path.id, { btn, meta, bar });
      cards.append(btn);
    }

    // ------------------------------------------------------------ Trees
    const sections = PATHS.map((path) => this.buildTree(path));

    // ------------------------------------------------------------ Detail card
    this.dIcon = h('span', { class: 'sk-d-icon' });
    this.dRing = h('span', { class: 'sk-d-ring' }, [this.dIcon]);
    this.dName = h('h4', { class: 'sk-d-name', 'data-testid': 'skill-detail-name' });
    this.dTier = h('span', { class: 'sk-d-tier' });
    this.dEffect = h('p', { class: 'sk-d-effect' });
    this.dNow = h('span', { class: 'sk-d-val' });
    this.dNext = h('span', { class: 'sk-d-val sk-d-val--next' });
    this.dNote = h('p', { class: 'sk-d-note', 'data-testid': 'skill-detail-note' });
    this.learnBtn = h('button', { class: 'buy-btn', type: 'button', 'data-testid': 'skill-learn' }) as HTMLButtonElement;
    this.maxBtn = h('button', { class: 'buy-btn buy-btn--ghost', type: 'button', 'data-testid': 'skill-learn-max' }) as HTMLButtonElement;
    this.learnBtn.addEventListener('click', () => {
      if (this.controller.upgradePathNode(this.selectedNode)) this.pulse(this.selectedNode);
      this.update();
    });
    this.maxBtn.addEventListener('click', () => {
      if (this.controller.upgradePathNodeMax(this.selectedNode) > 0) this.pulse(this.selectedNode);
      this.update();
    });
    const closeBtn = h('button', { class: 'sk-d-close', type: 'button', 'aria-label': 'Close', 'data-testid': 'skill-detail-close' }, ['×']);
    closeBtn.addEventListener('click', () => this.closeDetail());
    this.detail = h('section', { class: 'sk-detail', 'data-testid': 'skill-detail', 'aria-live': 'polite' }, [
      h('div', { class: 'sk-d-top' }, [this.dRing, h('div', { class: 'sk-d-head' }, [this.dTier, this.dName, this.dEffect]), closeBtn]),
      h('div', { class: 'sk-d-vals' }, [h('div', {}, [h('small', {}, ['Now']), this.dNow]), h('span', { class: 'sk-d-arrow', 'aria-hidden': 'true' }, ['→']), h('div', {}, [h('small', {}, ['Next level']), this.dNext])]),
      this.dNote,
      h('div', { class: 'sk-d-actions' }, [this.maxBtn, this.learnBtn]),
    ]);

    this.tree = h('div', { class: 'sk-tree-body', 'data-testid': 'tree-body' }, [spHero, cards, ...sections]);
    this.el = h('div', { class: 'sk-panel', 'data-testid': 'paths-panel' }, [rebirthCard, this.ascCard, this.lockedCard, this.tree]);
    // Detail is mounted on the screen shell (not in the scrolling body) so it stays put.
    this.detail.classList.add('sk-detail--docked');
    this.el.addEventListener('click', (e) => {
      const card = (e.target as El).closest<HTMLButtonElement>('button[data-path-tab]');
      if (card) {
        this.detailOpen = false;
        this.selectPath(card.dataset.pathTab as PathId);
        return;
      }
      const node = (e.target as El).closest<HTMLButtonElement>('button[data-node]');
      if (node) {
        this.selectedNode = node.dataset.node!;
        this.detailOpen = true;
        this.update();
        node.scrollIntoView({ block: 'nearest', behavior: 'smooth', inline: 'nearest' });
        return;
      }
      // A tap anywhere else on the screen puts the skill card away.
      if (this.detailOpen) this.closeDetail();
    });
    this.selectPath(this.selectedPath);
  }

  private buildTree(path: PathDef): El {
    const nodes = nodesForPath(path.id);
    const svgNs = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNs, 'svg');
    svg.setAttribute('class', 'sk-edges');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const box = h('div', { class: 'sk-tree', style: `--path: ${path.color}` });
    box.append(svg);
    nodes.forEach((node, i) => {
      const seat = SEATS[i] ?? SEATS[SEATS.length - 1];
      for (const req of node.requires) {
        const from = nodes.findIndex((n) => n.id === req);
        const a = SEATS[from];
        if (!a) continue;
        const el = document.createElementNS(svgNs, 'path');
        const midY = (a.y + seat.y) / 2;
        el.setAttribute('d', `M${a.x} ${a.y} C ${a.x} ${midY}, ${seat.x} ${midY}, ${seat.x} ${seat.y}`);
        el.setAttribute('vector-effect', 'non-scaling-stroke');
        el.setAttribute('class', 'sk-edge');
        svg.append(el);
        this.edges.push({ el, from: req, to: node.id });
      }
      const level = h('span', { class: 'sk-node-level' });
      const glyph = h('span', { class: 'sk-node-glyph' });
      fillArtSlotChain(glyph, [{ group: 'skills/nodes', id: node.id }, { group: 'skills/stats', id: node.stat }], STAT_GLYPH[node.stat]);
      const btn = h(
        'button',
        {
          class: `sk-node sk-node--t${i}`,
          type: 'button',
          'data-node': node.id,
          'data-testid': `node-${node.id}`,
          style: `left:${seat.x}%;top:${seat.y}%`,
          'aria-label': `${node.name}: ${formatBonus(node.stat, node.perLevel)} ${STAT_INFO[node.stat].label} per level`,
        },
        [h('span', { class: 'sk-node-orb' }, [glyph]), level, h('span', { class: 'sk-node-name' }, [node.name])],
      ) as HTMLButtonElement;
      this.nodes.set(node.id, { btn, level, def: node });
      box.append(btn);
    });
    this.treeBoxes.set(path.id, box);
    this.applyTreeBg(path.id, box);
    const section = h('section', { class: 'sk-path-section', style: `--path: ${path.color}`, 'data-path': path.id }, [
      h('div', { class: 'sk-path-head' }, [artOrSvg('skills/paths', path.id, PATH_EMBLEM[path.id], 'sk-path-emblem sk-path-emblem--lg'), h('div', {}, [h('h3', {}, [path.name]), h('p', {}, [path.focus])])]),
      box,
    ]);
    this.pathSections.set(path.id, section);
    return section;
  }

  private applyTreeBg(pathId: PathId, box: El): void {
    const url = paintedUrl('skills/trees', pathId);
    if (url) {
      box.style.setProperty('--tree-bg', `url("${new URL(url, document.baseURI).href}")`);
      box.classList.add('sk-tree--painted');
    } else {
      box.style.removeProperty('--tree-bg');
      box.classList.remove('sk-tree--painted');
    }
  }

  private applyRebirthPortal(): void {
    const url = paintedUrl('skills/rebirth', 'portal');
    if (url) {
      this.gateCore.style.setProperty('--portal-bg', `url("${new URL(url, document.baseURI).href}")`);
      this.gateCore.classList.add('rb-gate-core--painted');
    } else {
      this.gateCore.style.removeProperty('--portal-bg');
      this.gateCore.classList.remove('rb-gate-core--painted');
    }
  }

  private refreshPainted(): void {
    this.applyRebirthPortal();
    for (const [pathId, box] of this.treeBoxes) this.applyTreeBg(pathId, box);
    for (const [id, refs] of this.nodes) {
      const glyph = refs.btn.querySelector('.sk-node-glyph');
      if (glyph instanceof HTMLElement) {
        fillArtSlotChain(glyph, [{ group: 'skills/nodes', id }, { group: 'skills/stats', id: refs.def.stat }], STAT_GLYPH[refs.def.stat]);
      }
    }
    this.renderDetail();
    if (this.showBonuses) this.renderBonuses();
    this.update();
  }

  private selectPath(id: PathId): void {
    this.selectedPath = id;
    for (const [pathId, section] of this.pathSections) section.hidden = pathId !== id;
    for (const [pathId, card] of this.pathCards) {
      card.btn.setAttribute('aria-selected', String(pathId === id));
      setClass(card.btn, 'sk-path--on', pathId === id);
    }
    if (!this.selectedNode.startsWith(`${id}-`)) this.selectedNode = this.bestNodeFor(id);
    this.update();
  }

  /** The node to show first on a path: the first one that can be learned now, else the first not yet mastered. */
  private bestNodeFor(path: PathId): string {
    const nodes = nodesForPath(path);
    const ready = nodes.find((n) => {
      const st = this.stateOf(n);
      return st.open && st.affordable;
    });
    return (ready ?? nodes.find((n) => !this.stateOf(n).maxed) ?? nodes[0]).id;
  }

  private pulse(id: string): void {
    const btn = this.nodes.get(id)?.btn;
    if (!btn) return;
    btn.classList.remove('sk-node--pulse');
    void btn.offsetWidth;
    btn.classList.add('sk-node--pulse');
  }

  private stateOf(node: PathNodeDef): NodeState {
    const s = this.controller.sim.state;
    const level = s.paths[node.id] ?? 0;
    const maxed = level >= node.maxLevel;
    const cost = maxed ? 0 : pathNodeCost(node, level);
    const rebirthLocked = s.rebirths < node.rebirths;
    const ascensionLocked = s.ascensions < node.ascensions;
    const missing = node.requires.filter((r) => (s.paths[r] ?? 0) <= 0).map((r) => PATH_NODES.find((n) => n.id === r)?.name ?? r);
    const open = !maxed && !rebirthLocked && !ascensionLocked && missing.length === 0;
    return { level, maxed, cost, rebirthLocked, ascensionLocked, missing, open, affordable: this.controller.sim.skillPointsAvailable >= cost };
  }

  /** Hides the skill card (it opens again when a skill is tapped). */
  closeDetail(): void {
    if (!this.detailOpen) return;
    this.detailOpen = false;
    this.update();
  }

  /** The short line shown in the screen header. */
  headline(): string {
    const s = this.controller.sim.state;
    if (s.rebirths === 0) return this.controller.sim.rebirthPreview().allowed ? 'Rebirth ready' : '';
    return `${this.controller.sim.skillPointsAvailable} skill points`;
  }

  update(): void {
    const c = this.controller;
    const s = c.sim.state;
    const sp = c.sim.cfg.skillPoints;
    const preview = c.sim.rebirthPreview();
    const notation = c.settings.notation;

    // ------------------------------------------------------------ Rebirth hero
    setText(this.rebirthCount, `${formatNumber(s.rebirths, { notation })} ${s.rebirths === 1 ? 'Rebirth' : 'Rebirths'}`);
    const gate = preview.requiredStage;
    const progress = Math.max(0, Math.min(1, s.stage / gate));
    this.gateRing.style.setProperty('--p', progress.toFixed(3));
    setClass(this.gateRing, 'rb-gate--ready', preview.allowed);
    this.applyRebirthPortal();
    setText(this.gateText, preview.allowed ? `+${preview.skillPoints}` : `${s.stage}`);
    setText(this.gateSub, preview.allowed ? 'points' : `of ${gate}`);
    if (preview.allowed) {
      setText(this.rebirthSummary, `The Realm Guardian of stage ${gate} has fallen. Rebirth now for ${preview.skillPoints} skill points, or push deeper first: every stage past the gate adds more.`);
      setText(this.rewardPoints, `+${preview.skillPoints} skill points`);
      setText(this.rewardStart, preview.startStage > 1 ? `Restart on stage ${preview.startStage}` : 'Restart on stage 1');
    } else {
      setText(this.rebirthSummary, `Defeat the Realm Guardian on stage ${gate} to Rebirth for skill points. Each Rebirth raises the gate by ${BALANCE.rebirth.stage} stages. You are on stage ${s.stage}.`);
      setText(this.rewardPoints, `${sp.rebirthBase}+ skill points at the gate`);
      const toGo = gate - s.stage;
      setText(this.rewardStart, toGo > 0 ? `${toGo} stage${toGo === 1 ? '' : 's'} to go` : 'Defeat its Realm Guardian');
    }
    this.rebirthBtn.disabled = !preview.allowed;
    setClass(this.rebirthBtn, 'buy-btn--ready', preview.allowed);

    this.updateAscension();

    // ------------------------------------------------------------ Locked tree (before the first Rebirth)
    const treeOpen = s.rebirths > 0;
    this.lockedCard.hidden = treeOpen;
    this.tree.hidden = !treeOpen;
    this.detail.hidden = !treeOpen || !this.detailOpen;
    if (!treeOpen) {
      this.lockedCard.replaceChildren(
        h(
          'div',
          { class: 'sk-locked-emblems', 'aria-hidden': 'true' },
          PATHS.map((p) => {
            const emblem = artOrSvg('skills/paths', p.id, PATH_EMBLEM[p.id], 'sk-path-emblem');
            emblem.style.setProperty('--path', p.color);
            return emblem;
          }),
        ),
        h('h3', {}, ['Rebirth Skill Tree']),
        h('p', {}, [
          preview.allowed
            ? 'Six Guardian Paths of permanent bonuses that you keep through every Rebirth. Your first Rebirth opens them, and it is ready now.'
            : `Six Guardian Paths of permanent bonuses that you keep through every Rebirth. Your first Rebirth opens them: defeat the Realm Guardian on stage ${gate}. You are on stage ${s.stage}.`,
        ]),
        h('p', { class: 'sk-dim' }, [`A Rebirth grants ${sp.rebirthBase} skill points at the gate, plus more for every stage past it. The trees are deep: expect many Rebirths to master them.`]),
        h('p', { class: 'sk-locked-now' }, [preview.allowed ? `Rebirth now for ${preview.skillPoints} skill points.` : 'Keep climbing.']),
      );
      return;
    }

    // ------------------------------------------------------------ Skill points and bonuses
    const available = c.sim.skillPointsAvailable;
    setText(this.spCount, formatNumber(available, { notation }));
    setText(this.spSub, `skill point${available === 1 ? '' : 's'} · ${formatNumber(s.skillPointsEarned, { notation })} earned in all`);
    setText(this.summary, preview.allowed ? `Rebirth now for +${preview.skillPoints} more, or push deeper for extra.` : `Next Rebirth at stage ${gate}: ${sp.rebirthBase} points at the gate, more for every stage past it.`);
    this.bonusBtn.setAttribute('aria-expanded', String(this.showBonuses));
    setClass(this.bonusBtn, 'sk-bonus-btn--on', this.showBonuses);
    this.bonusList.hidden = !this.showBonuses;
    if (this.showBonuses) this.renderBonuses();

    // ------------------------------------------------------------ Nodes and edges
    const readyByPath = new Map<PathId, number>();
    const spentByPath = new Map<PathId, { nodes: number; levels: number; max: number }>();
    for (const [id, refs] of this.nodes) {
      const st = this.stateOf(refs.def);
      const path = refs.def.path;
      const tally = spentByPath.get(path) ?? { nodes: 0, levels: 0, max: 0 };
      tally.levels += st.level;
      tally.max += refs.def.maxLevel;
      if (st.level > 0) tally.nodes++;
      spentByPath.set(path, tally);
      if (st.open && st.affordable) readyByPath.set(path, (readyByPath.get(path) ?? 0) + 1);
      const btn = refs.btn;
      btn.style.setProperty('--p', (st.level / refs.def.maxLevel).toFixed(3));
      setClass(btn, 'sk-node--owned', st.level > 0);
      setClass(btn, 'sk-node--maxed', st.maxed);
      setClass(btn, 'sk-node--locked', !st.open && !st.maxed);
      setClass(btn, 'sk-node--ready', st.open && st.affordable);
      setClass(btn, 'sk-node--selected', id === this.selectedNode);
      setText(refs.level, st.maxed ? 'MAX' : st.ascensionLocked ? 'ASC' : st.rebirthLocked ? `R${refs.def.rebirths}` : `${st.level}/${refs.def.maxLevel}`);
    }
    for (const edge of this.edges) {
      const on = (s.paths[edge.from] ?? 0) > 0 && (s.paths[edge.to] ?? 0) > 0;
      const reachable = (s.paths[edge.from] ?? 0) > 0;
      edge.el.setAttribute('class', `sk-edge${on ? ' sk-edge--on' : reachable ? ' sk-edge--open' : ''}`);
    }
    for (const [id, card] of this.pathCards) {
      const t = spentByPath.get(id) ?? { nodes: 0, levels: 0, max: 1 };
      setText(card.meta, `${t.nodes}/${nodesForPath(id).length} skills · ${Math.round((t.levels / t.max) * 100)}%`);
      (card.bar.firstChild as El).style.transform = `scaleX(${(t.levels / t.max).toFixed(3)})`;
      setClass(card.btn, 'sk-path--ready', (readyByPath.get(id) ?? 0) > 0);
    }

    this.renderDetail();
  }

  private renderDetail(): void {
    const refs = this.nodes.get(this.selectedNode);
    if (!refs) return;
    const node = refs.def;
    const st = this.stateOf(node);
    const path = PATHS.find((p) => p.id === node.path)!;
    const index = nodesForPath(node.path).indexOf(node);
    this.detail.style.setProperty('--path', path.color);
    fillArtSlotChain(this.dIcon, [{ group: 'skills/nodes', id: node.id }, { group: 'skills/stats', id: node.stat }], STAT_GLYPH[node.stat]);
    this.dRing.style.setProperty('--p', (st.level / node.maxLevel).toFixed(3));
    setText(this.dName, node.name);
    setText(this.dTier, `${path.name.replace(/^The /, '')} · ${SEATS[index]?.tier ?? 'Skill'} · level ${st.level}/${node.maxLevel}`);
    setText(this.dEffect, `${formatBonus(node.stat, node.perLevel)} ${STAT_INFO[node.stat].label} per level`);
    setText(this.dNow, st.level > 0 ? formatBonus(node.stat, node.perLevel * st.level) : '—');
    setText(this.dNext, st.maxed ? 'Mastered' : formatBonus(node.stat, node.perLevel * (st.level + 1)));
    const available = this.controller.sim.skillPointsAvailable;
    let note = '';
    if (st.maxed) note = 'Mastered: this skill is at its highest level.';
    else if (st.ascensionLocked) note = 'Opens after your first Ascension.';
    else if (st.rebirthLocked) note = `Opens after ${node.rebirths} Rebirths (you have ${this.controller.sim.state.rebirths}).`;
    else if (st.missing.length) note = `Learn ${st.missing.join(' and ')} first.`;
    else if (!st.affordable) note = `Needs ${st.cost} skill points: ${st.cost - available} more.`;
    else note = `Costs ${st.cost} skill point${st.cost === 1 ? '' : 's'}. Each level costs a little more than the last.`;
    setText(this.dNote, note);
    setClass(this.dNote, 'sk-d-note--warn', !st.maxed && (!st.open || !st.affordable));

    const can = st.open && st.affordable;
    this.learnBtn.disabled = !can;
    setClass(this.learnBtn, 'buy-btn--ready', can);
    setText(this.learnBtn, st.maxed ? 'Mastered' : st.level === 0 ? `Learn · ${st.cost} SP` : `Level up · ${st.cost} SP`);
    // How many levels the points buy right now.
    let levels = 0;
    let total = 0;
    if (can) {
      for (let l = st.level; l < node.maxLevel; l++) {
        const cost = pathNodeCost(node, l);
        if (total + cost > available) break;
        total += cost;
        levels++;
      }
    }
    this.maxBtn.hidden = levels < 2;
    setText(this.maxBtn, `+${levels} levels · ${total} SP`);
  }

  private updateAscension(): void {
    const sim = this.controller.sim;
    const s = sim.state;
    const cfg = sim.cfg.ascension;
    // The card shows once the climb to the first Ascension is half done, and stays after it.
    const visible = s.ascensions > 0 || s.rebirths >= Math.floor(cfg.minRebirths / 2);
    this.ascCard.hidden = !visible;
    if (!visible) return;
    const preview = sim.ascensionPreview();
    setText(this.ascCount, `${s.ascensions} ${s.ascensions === 1 ? 'Ascension' : 'Ascensions'}`);
    const stars = sim.starsAvailable;
    setText(this.ascStars, `${stars} ${stars === 1 ? 'Star' : 'Stars'}`);
    if (preview.allowed) {
      setText(this.ascSummary, `Ascend for ${preview.stars} Ascension Stars. More Rebirths before you Ascend pay more Stars (+${cfg.starsPerRebirth} each). Each Ascension raises the next one's Rebirth goal by ${cfg.rebirthsPerAscension}. Stars buy Constellations that never reset, and every Ascension opens the Ascendant skill of each path.`);
    } else {
      setText(this.ascSummary, `Reach ${preview.requiredRebirths} Rebirths to Ascend (you have ${s.rebirths}). Ascending trades your Rebirths and skill tree for Ascension Stars: permanent power that makes every later climb faster.`);
    }
    const armed = Date.now() < this.ascArmedUntil && preview.allowed;
    this.ascBtn.disabled = !preview.allowed;
    setClass(this.ascBtn, 'buy-btn--ready', preview.allowed);
    setClass(this.ascBtn, 'asc-btn--armed', armed);
    setText(this.ascBtn, armed ? 'Tap again to Ascend' : preview.allowed ? `Ascend · +${preview.stars} Stars` : `Ascend at ${preview.requiredRebirths} Rebirths`);
    for (const def of CONSTELLATIONS) {
      const row = this.constRows.get(def.id);
      if (!row) continue;
      const level = s.constellations[def.id] ?? 0;
      const lock = sim.constellationLockReason(def.id);
      setText(row.level, `${level}/${def.maxLevel}`);
      const now = constellationValue(def, level);
      setText(row.value, def.effect.kind === 'stat' ? (level > 0 ? `Now ${formatBonus(def.effect.stat, now)} ${STAT_INFO[def.effect.stat].label}` : `${formatBonus(def.effect.stat, def.effect.perLevel)} ${STAT_INFO[def.effect.stat].label} per level`) : `${level > 0 ? `Now +${Math.round(now * 100)}%` : `+${Math.round(def.effect.perLevel * 100)}% per level`} skill points`);
      row.btn.disabled = lock !== null;
      setClass(row.btn, 'buy-btn--ready', lock === null);
      setText(row.btn, level >= def.maxLevel ? 'Mastered' : `${constellationCost(def, level)} ★`);
    }
  }

  private renderBonuses(): void {
    const s = this.controller.sim.state;
    const totals = new Map<StatKey, number>();
    for (const node of PATH_NODES) {
      const level = s.paths[node.id] ?? 0;
      if (level > 0) totals.set(node.stat, (totals.get(node.stat) ?? 0) + node.perLevel * level);
    }
    if (!totals.size) {
      this.bonusList.replaceChildren(h('p', { class: 'sk-dim' }, ['No skills learned yet. Pick a path and tap a glowing skill.']));
      return;
    }
    this.bonusList.replaceChildren(
      ...[...totals.entries()].map(([stat, value]) => {
        const glyph = h('span', { class: 'sk-bonus-glyph' });
        fillArtSlot(glyph, 'skills/stats', stat, STAT_GLYPH[stat]);
        return h('span', { class: 'sk-bonus' }, [glyph, h('b', {}, [formatBonus(stat, value)]), h('span', {}, [STAT_INFO[stat].label])]);
      }),
    );
  }
}
