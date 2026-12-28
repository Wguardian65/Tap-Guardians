import { COMPANION_TEAMS } from '../../content/companionTeams';
import { COMPANIONS, companionPortraitUrl, getCompanionDef, type CompanionDef } from '../../content/companions';
import { formatBonus, STAT_INFO } from '../../content/stats';
import { formatNumber } from '../../core/format';
import { BUY_MODES, type BuyMode } from '../../economy/formulas';
import type { GameController } from '../../game/GameController';
import { canRecruit, companionPassive, companionRecruitCost, MAX_SHOWN_COMPANIONS, milestonesReached, quoteCompanionPurchase, shownCompanions } from '../../systems/companions';
import { EVOLUTION_TIERS, evolutionTierDef, evolvedForm, nextEvolution } from '../../content/evolutions';
import { h, setClass, setText, type El } from '../dom';
import { essenceIcon } from '../essenceIcon';
import { onPaintedArtReady, paintedUrl } from '../paintedArt';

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
  name: El;
  title: El;
  form: El;
  portraitImg: HTMLImageElement;
  evoBox: El;
  evoText: El;
  evoBtn: HTMLButtonElement;
  evoCost: El;
}

/** "Kael the Bladeborn" → "Kael". */
const shortName = (id: string): string => (getCompanionDef(id)?.name ?? id).split(/[ ,]/)[0];

const ATTACK_LABEL = { melee: 'Melee', ranged: 'Ranged', magic: 'Magic' } as const;

/** Teams listed before "Show all", so the companions themselves stay near the top. */
const TEAMS_SHOWN = 2;

/** Recruit and upgrade companions. Cards are built once and updated in place so frequent gold changes never rebuild the DOM under the cursor. */
export class CompanionsPanel {
  readonly el: El;
  private cards = new Map<string, CardRefs>();
  private summary: El;
  private buyModes: El;
  private controller: GameController;

  private readonly list: El;
  private readonly upcoming: El;
  private readonly upcomingHead: El;
  private layoutKey: string | null = null;

  private readonly essenceChip: El;
  private readonly essenceCount: El;
  private readonly essenceToday: El;
  private lastEssence = -1;
  private readonly teams: El;
  private readonly teamList = h('div', { class: 'team-list' });
  private readonly teamsMore = h('button', { class: 'teams-more', type: 'button', hidden: '', 'data-testid': 'teams-more' });
  private allTeams = false;
  private teamKey = '';

  constructor(controller: GameController) {
    this.controller = controller;
    onPaintedArtReady(() => this.update());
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
    this.list = list;
    // Companions that cannot be recruited yet sit in a compact grid of silhouettes under the roster.
    this.upcoming = h('div', { class: 'companion-upcoming', 'data-testid': 'companion-upcoming' });
    this.upcomingHead = h('div', { class: 'journal-head companion-upcoming-head' }, [h('h3', {}, ['Coming up']), h('span', {})]);
    for (const def of COMPANIONS) {
      const card = this.buildCard(def);
      this.cards.set(def.id, card);
      list.append(card.root);
    }
    list.addEventListener('click', (e) => {
      const evolve = (e.target as El).closest<HTMLButtonElement>('button[data-evolve]');
      if (evolve) {
        if (!evolve.disabled) this.controller.evolveCompanion(evolve.dataset.evolve!);
        this.update();
        return;
      }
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
    this.teams = h('section', { class: 'teams', 'data-testid': 'companion-teams', hidden: '' }, [
      h('h3', {}, ['Companion Teams']),
      h('p', { class: 'teams-note' }, ['Each pair gives its bonus while both stand on the battlefield.']),
      this.teamList,
      this.teamsMore,
    ]);
    this.teamsMore.addEventListener('click', () => {
      this.allTeams = !this.allTeams;
      this.teamKey = '';
      this.update();
    });
    this.teamList.addEventListener('click', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-team]');
      if (btn && !btn.disabled && this.controller.fieldTeam(btn.dataset.team!)) this.update();
    });
    this.essenceCount = h('b', { 'data-testid': 'essence-count' });
    this.essenceToday = h('span', { class: 'essence-today', 'data-testid': 'essence-today' });
    this.essenceChip = h(
      'div',
      { class: 'essence-chip', 'data-testid': 'essence-chip', hidden: '', title: 'Evolution Essence evolves companions. It drops from bosses past stage 200, Realm Guardians, Bronze chests and better, and Guild Raid tiers.' },
      [essenceIcon(), h('span', { class: 'essence-chip-text' }, [this.essenceCount, ' Evolution Essence']), this.essenceToday],
    );
    this.el = h('div', { class: 'companions-panel', 'data-testid': 'companions-panel' }, [
      this.summary,
      this.essenceChip,
      h('div', { class: 'companion-toolbar' }, [
        h('span', { class: 'companion-toolbar-label' }, ['Upgrade amount']),
        this.buyModes,
      ]),
      this.teams,
      list,
      this.upcomingHead,
      this.upcoming,
    ]);
  }

  /** Teams the player can field, and the next one a recruit would complete. Active pairs first; the rest fold away. */
  private updateTeams(shownIds: Set<string>): void {
    const owned = this.controller.sim.state.companions;
    const ready = COMPANION_TEAMS.filter((t) => t.members.every((id) => owned[id]));
    const next = COMPANION_TEAMS.find((t) => !ready.includes(t) && t.members.some((id) => owned[id]));
    this.teams.hidden = ready.length === 0 && Object.keys(owned).length === 0;
    const isActive = (t: (typeof COMPANION_TEAMS)[number]) => t.members.every((id) => shownIds.has(id));
    const every = [...ready.filter(isActive), ...ready.filter((t) => !isActive(t)), ...(next ? [next] : [])];
    const rows = this.allTeams ? every : every.slice(0, TEAMS_SHOWN);
    this.teamsMore.hidden = every.length <= TEAMS_SHOWN;
    setText(this.teamsMore, this.allTeams ? 'Show fewer' : `Show all ${every.length} teams`);
    this.teamsMore.setAttribute('aria-expanded', String(this.allTeams));
    const key = rows.map((t) => `${t.id}:${t.members.map((id) => (owned[id] ? (shownIds.has(id) ? 2 : 1) : 0)).join('')}`).join('|');
    if (key === this.teamKey) return;
    this.teamKey = key;
    this.teamList.replaceChildren(
      ...rows.map((team) => {
        const usable = ready.includes(team);
        const active = usable && team.members.every((id) => shownIds.has(id));
        const missing = team.members.filter((id) => !owned[id]).map((id) => getCompanionDef(id)?.name ?? id);
        return h('div', { class: `team${active ? ' team--active' : ''}${usable ? '' : ' team--locked'}`, 'data-testid': `team-${team.id}` }, [
          h('div', { class: 'team-faces', 'aria-hidden': 'true' }, team.members.map((id) => h('img', { src: companionPortraitUrl(id), alt: '', loading: 'lazy', draggable: 'false' }))),
          h('div', { class: 'team-body' }, [
            h('b', {}, [team.name]),
            h('span', { class: 'team-bonus' }, [`${formatBonus(team.stat, team.value)} ${STAT_INFO[team.stat].label.toLowerCase()}`]),
            h('span', { class: 'team-who' }, [usable ? team.members.map((id) => shortName(id)).join(' and ') : `Recruit ${missing.join(' and ')}`]),
          ]),
          ...(usable
            ? [h('button', { class: 'team-btn', type: 'button', 'data-team': team.id, 'data-testid': `team-btn-${team.id}`, ...(active ? { disabled: '' } : {}) }, [active ? 'Active' : 'Use'])]
            : []),
        ]);
      }),
    );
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
    const name = h('h3', {}, [def.name]);
    const title = h('p', { class: 'companion-title' }, [def.title]);
    const form = h('span', { class: 'companion-form', 'data-testid': `companion-form-${def.id}`, hidden: '' });
    const evoText = h('span', { class: 'companion-evo-text' });
    const evoCost = h('span', { class: 'buy-cost' });
    const evoBtn = h('button', { class: 'companion-evolve', type: 'button', 'data-evolve': def.id, 'data-testid': `companion-evolve-${def.id}` }, [
      h('span', {}, ['Evolve']),
      h('span', { class: 'companion-cost' }, [evoCost]),
      h('span', { class: 'companion-evo-essence', 'data-testid': `companion-evolve-essence-${def.id}` }, [essenceIcon(), h('span', {})]),
    ]) as HTMLButtonElement;
    const evoBox = h('div', { class: 'companion-evo', 'data-testid': `companion-evo-${def.id}`, hidden: '' }, [evoText, evoBtn]);
    const portrait = this.portrait(def);
    const root = h('article', { class: 'companion-card', 'data-companion-card': def.id }, [
      portrait,
      h('div', { class: 'companion-body' }, [
        h('div', { class: 'companion-head' }, [
          name,
          form,
          h('span', { class: 'companion-attack' }, [ATTACK_LABEL[def.attack]]),
        ]),
        title,
        h('p', { class: 'companion-lore' }, [def.lore]),
        h('div', { class: 'companion-chips' }, [
          h('span', { class: 'companion-chip companion-chip--level' }, ['Lv ', level]),
          h('span', { class: 'companion-chip companion-chip--dps' }, [dps, h('small', {}, [' /s'])]),
          h('span', { class: 'companion-chip companion-chip--passive' }, [passive]),
        ]),
        h('p', { class: 'companion-next-line' }, ['Next bonus at ', next]),
        lock,
      ]),
      h('div', { class: 'companion-buttons' }, [action, show]),
      evoBox,
    ]);
    const portraitImg = portrait.querySelector('img') as HTMLImageElement;
    return { root, level, dps, passive, next, lock, action, actionLabel, cost, show, name, title, form, portraitImg, evoBox, evoText, evoBtn, evoCost };
  }

  /** The companion's card portrait, with a letter badge kept underneath in case the file is missing. */
  private portrait(def: CompanionDef): El {
    const img = h('img', { class: 'companion-portrait', src: companionPortraitUrl(def.id), alt: '', loading: 'lazy', draggable: 'false' });
    img.addEventListener('error', () => img.remove());
    return h('div', { class: 'companion-badge companion-badge--art', style: `--badge: ${def.art.palette.accent}`, 'aria-hidden': 'true' }, [def.name.charAt(0), img]);
  }

  /** Evolved name, title, portrait, form badge and the Evolve button. */
  private updateEvolution(def: CompanionDef, refs: CardRefs, level: number): void {
    const c = this.controller;
    const tier = c.sim.evolutionOf(def.id);
    const form = evolvedForm(def.id, tier);
    setText(refs.name, form?.name ?? def.name);
    setText(refs.title, form?.title ?? def.title);
    refs.form.hidden = tier < 2;
    setText(refs.form, evolutionTierDef(tier)?.label ?? '');
    refs.root.dataset.evolution = String(tier);
    const evolvedArt = tier >= 2 ? paintedUrl('companions/evolved', `${def.id}-${tier}`) : null;
    const src = evolvedArt ?? companionPortraitUrl(def.id);
    if (refs.portraitImg && refs.portraitImg.getAttribute('src') !== src) refs.portraitImg.setAttribute('src', src);
    const next = nextEvolution(tier);
    // Shown once the companion is within reach of its next form (half the level), or after any evolution.
    const visible = !!next ? level >= next.level / 2 || tier >= 2 : tier >= 2;
    refs.evoBox.hidden = !visible;
    if (!visible) return;
    if (!next) {
      setText(refs.evoText, `Fully evolved: ×${EVOLUTION_TIERS[EVOLUTION_TIERS.length - 1].damage} damage and a stronger passive, kept forever.`);
      refs.evoBtn.hidden = true;
      return;
    }
    const nextForm = evolvedForm(def.id, next.tier);
    const reason = c.sim.evolutionLockReason(def.id);
    setText(
      refs.evoText,
      `${next.label}: ${nextForm?.name ?? def.name}. ×${next.damage} damage and a stronger passive, kept through every Rebirth.${reason && reason !== 'Not enough gold' ? ` ${reason}.` : ''}`,
    );
    refs.evoBtn.hidden = false;
    setText(refs.evoCost, formatNumber(c.sim.evolutionPrice(def.id), { notation: c.settings.notation }));
    const essenceText = refs.evoBtn.querySelector('.companion-evo-essence > span:last-child') as El;
    setText(essenceText, `${next.essence}`);
    setClass(refs.evoBtn.querySelector('.companion-evo-essence') as El, 'is-short', c.sim.state.evolutionEssence < next.essence);
    refs.evoBtn.title = reason ?? '';
    refs.evoBtn.disabled = reason !== null;
    setClass(refs.evoBtn, 'companion-evolve--ready', reason === null);
  }

  /** Essence held and today's capped drops; shown once Essence or an evolution is within reach. */
  private updateEssence(): void {
    const s = this.controller.sim.state;
    const cap = this.controller.sim.cfg.essence.dailyCap;
    const near = Object.values(s.companions).some((lv) => lv >= EVOLUTION_TIERS[0].level / 2);
    this.essenceChip.hidden = !(s.evolutionEssence > 0 || near || Object.keys(s.evolutions).length > 0);
    if (this.essenceChip.hidden) return;
    setText(this.essenceCount, String(s.evolutionEssence));
    if (this.lastEssence >= 0 && s.evolutionEssence > this.lastEssence) {
      this.essenceChip.classList.remove('essence-chip--gain');
      void this.essenceChip.offsetWidth;
      this.essenceChip.classList.add('essence-chip--gain');
    }
    this.lastEssence = s.evolutionEssence;
    const today = s.essenceToday.day === new Date().toISOString().slice(0, 10) ? s.essenceToday.amount : 0;
    setText(this.essenceToday, `${today}/${cap} today`);
    setClass(this.essenceToday, 'is-capped', today >= cap);
  }

  /** Recruitable companions in the roster, the rest as silhouettes under "Coming up". Moves cards only on change. */
  private layout(): void {
    const s = this.controller.sim.state;
    const locked = COMPANIONS.filter((d) => !(s.companions[d.id] ?? 0) && !canRecruit(d, s.companions));
    const key = locked.map((d) => d.id).join('|');
    if (key === this.layoutKey) return;
    this.layoutKey = key;
    const lockedIds = new Set(locked.map((d) => d.id));
    this.list.replaceChildren(...COMPANIONS.filter((d) => !lockedIds.has(d.id)).map((d) => this.cards.get(d.id)!.root));
    this.upcoming.replaceChildren(...locked.map((d) => this.cards.get(d.id)!.root));
    this.upcoming.hidden = locked.length === 0;
    this.upcomingHead.hidden = locked.length === 0;
    setText(this.upcomingHead.lastElementChild as El, `${locked.length} more to recruit`);
  }

  update(): void {
    const c = this.controller;
    this.updateEssence();
    const s = c.sim.state;
    const recruitedCount = Object.keys(s.companions).length;
    const shown = shownCompanions(s.companions, s.cosmetics.shownCompanions);
    const shownIds = new Set(shown.map((d) => d.id));
    setText(
      this.summary,
      `${recruitedCount} of ${COMPANIONS.length} recruited · ${shown.length} of ${MAX_SHOWN_COMPANIONS} are on the battlefield. Every companion strikes, shown or not; the ones on the field also give their team bonuses.`,
    );
    this.updateTeams(shownIds);
    this.layout();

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

      this.updateEvolution(def, refs, level);
      const passive = companionPassive(def, Math.max(1, level), c.sim.evolutionOf(def.id));
      // Before the first milestone the bonus is still zero: say what each one will give instead.
      setText(refs.passive, recruited && milestonesReached(level, def.milestones) > 0 ? `${formatBonus(passive.stat, passive.value)} ${STAT_INFO[passive.stat].label}` : `${formatBonus(def.passive.stat, def.passive.perMilestone)} ${STAT_INFO[def.passive.stat].label} per milestone`);

      const reached = milestonesReached(level, def.milestones);
      const nextMilestone = def.milestones[reached];
      setText(refs.next, recruited ? (nextMilestone ? `level ${nextMilestone}` : 'every milestone reached') : `level ${def.milestones[0]}`);

      if (!unlocked) {
        const previous = COMPANIONS.find((p) => p.tier === def.tier - 1);
        setText(refs.lock, previous ? `After ${previous.name.split(/[ ,]/)[0]}` : '');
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
