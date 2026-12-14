import {
  BESTIARY_ENTRIES,
  BESTIARY_RANKS,
  MAX_BESTIARY_RANK,
  bestiaryClaimable,
  bestiaryNext,
  bestiaryRank,
  bestiaryUnclaimed,
  realmBestiaryRanks,
  type BestiaryEntry,
} from '../../content/bestiary';
import { getMonsterDef } from '../../content/monsters';
import { REALMS, realmIndexForStage } from '../../content/realms';
import type { GameController } from '../../game/GameController';
import { h, icon, setClass, setText, type El } from '../dom';
import { realmBackdropUrl, setMonsterPortrait } from '../monsterPortrait';

interface PageRefs {
  entry: BestiaryEntry;
  root: HTMLButtonElement;
  portrait: El;
  name: El;
  rank: El;
  pips: El[];
  fill: HTMLElement;
  progress: El;
  claim: HTMLButtonElement;
  lore: El;
  painted: boolean;
}

interface RealmRefs {
  root: El;
  bonus: El;
  count: El;
  lockNote: El;
  grid: El;
  pages: PageRefs[];
}

const fmtKills = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.floor(n / 1000)}K` : n.toLocaleString('en-US'));

/**
 * The Monster Bestiary: one section per realm, one page per monster. Pages are built once and updated in
 * place; portraits load only for realms the player has reached, so opening the book stays cheap.
 */
export class BestiaryPanel {
  readonly el: El;
  private readonly controller: GameController;
  private readonly summary: El;
  private readonly claimAll: HTMLButtonElement;
  private readonly realms: RealmRefs[] = [];

  constructor(controller: GameController) {
    this.controller = controller;
    this.summary = h('p', { class: 'panel-intro', 'data-testid': 'bestiary-summary' });
    this.claimAll = h('button', { type: 'button', class: 'buy-btn buy-btn--ready bestiary-claim-all', 'data-testid': 'bestiary-claim-all' });
    this.claimAll.addEventListener('click', () => {
      this.controller.claimAllBestiary();
      this.update();
    });
    const intro = h('p', { class: 'setting-hint bestiary-intro' }, [
      `Defeat a realm's monsters to fill its pages. Every rank above Discovered adds ${Math.round(this.controller.main.cfg.bestiary.damagePerRank * 100)}% damage against that realm, and each new rank pays Realm Crystals.`,
    ]);
    const sections = REALMS.map((realm) => {
      const bonus = h('span', { class: 'bestiary-realm__bonus' });
      const count = h('span', { class: 'bestiary-realm__count' });
      const lockNote = h('p', { class: 'bestiary-realm__lock' });
      const grid = h('div', { class: 'bestiary-grid' });
      const pages = BESTIARY_ENTRIES.filter((e) => e.realmId === realm.id).map((e) => this.makePage(e));
      for (const p of pages) grid.append(p.root);
      const head = h('div', { class: 'bestiary-realm__head' }, [h('h3', { class: 'bestiary-realm__name' }, [realm.name]), count, bonus]);
      head.style.backgroundImage = `linear-gradient(90deg, rgba(14, 9, 24, 0.92), rgba(14, 9, 24, 0.55)), url("${realmBackdropUrl(realm.id)}")`;
      const root = h('section', { class: 'bestiary-realm', 'data-testid': `bestiary-realm-${realm.id}` }, [head, lockNote, grid]);
      const refs: RealmRefs = { root, bonus, count, lockNote, grid, pages };
      this.realms.push(refs);
      return root;
    });
    this.el = h('div', { class: 'panel bestiary-panel', 'data-testid': 'bestiary-panel' }, [
      h('div', { class: 'bestiary-top' }, [this.summary, this.claimAll]),
      intro,
      ...sections,
    ]);
  }

  private makePage(entry: BestiaryEntry): PageRefs {
    const portrait = h('div', { class: 'monster-portrait bestiary-page__art', role: 'img' });
    const name = h('span', { class: 'bestiary-page__name' });
    const rank = h('span', { class: 'bestiary-page__rank' });
    const pips = Array.from({ length: MAX_BESTIARY_RANK }, () => h('i', { class: 'bestiary-pip' }));
    const fill = h('span', { class: 'bestiary-page__fill' });
    const progress = h('span', { class: 'bestiary-page__progress' });
    const claim = h('button', { type: 'button', class: 'buy-btn buy-btn--ready bestiary-page__claim', 'data-testid': `bestiary-claim-${entry.id}` });
    const lore = h('span', { class: 'bestiary-page__lore' });
    const root = h(
      'button',
      { type: 'button', class: `bestiary-page${entry.isBoss ? ' bestiary-page--boss' : ''}`, 'data-testid': `bestiary-page-${entry.id}`, 'aria-expanded': 'false' },
      [
        h('span', { class: 'bestiary-page__frame' }, [portrait]),
        name,
        h('span', { class: 'bestiary-pips', 'aria-hidden': 'true' }, pips),
        rank,
        h('span', { class: 'bestiary-page__bar' }, [fill]),
        progress,
        lore,
      ],
    );
    root.append(claim);
    claim.addEventListener('click', (e) => {
      e.stopPropagation();
      this.controller.claimBestiary(entry.id);
      this.update();
    });
    root.addEventListener('click', () => {
      if (!this.controller.main.state.bestiary[entry.id]) return;
      const open = root.getAttribute('aria-expanded') !== 'true';
      root.setAttribute('aria-expanded', String(open));
    });
    return { entry, root, portrait, name, rank, pips, fill, progress, claim, lore, painted: false };
  }

  /** Crystals waiting across the book. */
  claimableCrystals(): number {
    const book = this.controller.main.state.bestiary;
    let total = 0;
    for (const e of BESTIARY_ENTRIES) if (bestiaryClaimable(e, book[e.id])) total += bestiaryUnclaimed(e, book[e.id]);
    return total;
  }

  headline(): string {
    const book = this.controller.main.state.bestiary;
    const found = BESTIARY_ENTRIES.filter((e) => book[e.id]).length;
    return `${found}/${BESTIARY_ENTRIES.length} discovered`;
  }

  update(): void {
    const state = this.controller.main.state;
    const book = state.bestiary;
    const cfg = this.controller.main.cfg;
    const reached = realmIndexForStage(state.highestStage);
    let found = 0;
    let ranks = 0;
    for (const realm of this.realms) {
      const realmDef = REALMS[this.realms.indexOf(realm)]!;
      let realmFound = 0;
      for (const p of realm.pages) {
        const rec = book[p.entry.id];
        const kills = rec?.kills ?? 0;
        const rank = bestiaryRank(p.entry, kills, cfg);
        if (rec) realmFound++;
        ranks += rank;
        this.updatePage(p, kills, rank, rec ? bestiaryUnclaimed(p.entry, rec, cfg) : 0, realmDef.index <= reached || !!rec);
      }
      found += realmFound;
      const locked = realmDef.index > reached && realmFound === 0;
      setClass(realm.root, 'bestiary-realm--locked', locked);
      realm.grid.hidden = locked;
      setText(realm.lockNote, locked ? `Reach stage ${realmDef.index * cfg.stage.stagesPerRealm + 1} to find this realm's monsters.` : '');
      realm.lockNote.hidden = !locked;
      setText(realm.count, `${realmFound}/${realm.pages.length}`);
      const bonusRanks = realmBestiaryRanks(book, realmDef.id, cfg);
      setText(realm.bonus, bonusRanks > 0 ? `+${Math.round(bonusRanks * cfg.bestiary.damagePerRank * 100)}% damage` : '');
    }
    setText(this.summary, `${found}/${BESTIARY_ENTRIES.length} discovered · ${ranks}/${BESTIARY_ENTRIES.length * MAX_BESTIARY_RANK} ranks`);
    const waiting = this.claimableCrystals();
    this.claimAll.hidden = waiting === 0;
    this.claimAll.replaceChildren(`Claim all ${waiting}`, icon('crystal', 'icon icon-inline'));
  }

  private updatePage(p: PageRefs, kills: number, rank: number, crystals: number, reachable: boolean): void {
    const def = getMonsterDef(p.entry.id);
    const known = rank > 0;
    if (reachable && !p.painted) {
      p.painted = true;
      setMonsterPortrait(p.portrait, p.entry.id);
    }
    setClass(p.root, 'bestiary-page--unknown', !known);
    setClass(p.root, `bestiary-page--rank${rank}`, true);
    for (let r = 0; r <= MAX_BESTIARY_RANK; r++) if (r !== rank) p.root.classList.remove(`bestiary-page--rank${r}`);
    setText(p.name, known ? def.name : '???');
    setText(p.rank, known ? `${BESTIARY_RANKS[rank - 1]}${p.entry.isBoss ? ' · Realm boss' : ''}` : p.entry.isBoss ? 'Realm boss' : 'Not yet defeated');
    p.pips.forEach((pip, i) => setClass(pip, 'on', i < rank));
    const next = bestiaryNext(p.entry, kills);
    const prevAt = rank > 0 ? (p.entry.isBoss ? this.controller.main.cfg.bestiary.bossKills : this.controller.main.cfg.bestiary.kills)[rank - 1]! : 0;
    const share = next ? Math.max(0, Math.min(1, (kills - prevAt) / Math.max(1, next.at - prevAt))) : 1;
    p.fill.style.width = `${(share * 100).toFixed(1)}%`;
    setText(p.progress, next ? `${fmtKills(kills)} / ${fmtKills(next.at)}` : `${fmtKills(kills)} · Mastered`);
    setText(p.lore, known ? def.lore : '');
    p.root.setAttribute('aria-label', known ? `${def.name}, ${BESTIARY_RANKS[rank - 1]}, ${kills} defeated` : 'Undiscovered monster');
    p.claim.hidden = crystals === 0;
    if (crystals > 0) p.claim.replaceChildren(`+${crystals}`, icon('crystal', 'icon icon-inline'));
  }
}
