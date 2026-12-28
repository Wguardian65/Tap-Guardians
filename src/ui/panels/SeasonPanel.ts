import { CHEST_TIERS } from '../../content/chests';
import { getExclusiveCosmetic, getSlashTrail } from '../../content/cosmetics';
import { getMonsterDef } from '../../content/monsters';
import { activeSeasonEvent, seasonEnd, type SeasonReward } from '../../content/seasons';
import { getTitleDef } from '../../content/titles';
import { formatDay, formatDuration, formatNumber } from '../../core/format';
import type { GameController } from '../../game/GameController';
import { loadPaintedFxDom, paintedCosmeticPreviewUrl, paintedTrailPreviewUrl } from '../../rendering/art/paintedFx';
import { h, icon, setClass, setText, type El } from '../dom';
import { fillArtSlot, onPaintedArtReady, paintedUrl } from '../paintedArt';
import { setMonsterPortrait } from '../monsterPortrait';

const DAY_MS = 86_400_000;

/** Plain words for one milestone reward. */
export function describeSeasonReward(reward: SeasonReward): string {
  switch (reward.kind) {
    case 'crystals':
      return `${reward.amount} Realm Crystals`;
    case 'keys':
      return `${reward.count}× ${CHEST_TIERS[reward.tier]?.keyName ?? 'Key'}`;
    case 'trail':
      return `${getSlashTrail(reward.id)?.name ?? 'Slash trail'} (slash trail)`;
    case 'cosmetic': {
      const def = getExclusiveCosmetic(reward.id);
      return def ? `${def.name} (${def.kind === 'guardianAura' ? 'aura' : def.kind === 'profileBorder' ? 'portrait border' : 'weapon skin'})` : 'Cosmetic';
    }
    case 'title':
      return `Title: ${getTitleDef(reward.id)?.name ?? reward.id}`;
  }
}

interface MilestoneRefs {
  root: El;
  status: El;
  claim: HTMLButtonElement;
  prize: El | null;
}

/** The milestones worth showing off at the top: a cosmetic, a slash trail or a title. */
const isPrize = (r: SeasonReward): boolean => r.kind === 'trail' || r.kind === 'cosmetic' || r.kind === 'title';

/**
 * The seasonal event screen: countdown, the season's currency, today's present, the reward track and the event's
 * monsters. It only shows while a season with an event is running.
 */
export class SeasonPanel {
  readonly el: El;
  private readonly controller: GameController;
  private readonly hero: El;
  private readonly title: El;
  private readonly when: El;
  private readonly lore: El;
  private readonly total: El;
  private readonly nextText: El;
  private readonly nextBar: El;
  private readonly presentBtn: HTMLButtonElement;
  private readonly presentText: El;
  private readonly track: El;
  private readonly bonus: El;
  private readonly bonusText: El;
  private readonly bonusBtn: HTMLButtonElement;
  private readonly monsters: El;
  private readonly prizes: El;
  private readonly nextReward: El;
  private readonly stats: El;
  private milestones: MilestoneRefs[] = [];
  private builtFor = '';
  private flake!: El;
  private gift!: El;
  private readonly weather = h('div', { class: 'ev-snow', 'aria-hidden': 'true' });
  private readonly giftTitle = h('h4', {}, ['Daily present']);
  private readonly how = h('ul', { class: 'ev-how' });

  constructor(controller: GameController) {
    this.controller = controller;
    this.title = h('h3', { class: 'ev-title' });
    this.when = h('span', { class: 'ev-when', 'data-testid': 'season-countdown' });
    this.lore = h('p', { class: 'ev-lore' });
    this.total = h('b', { class: 'ev-total', 'data-testid': 'season-total' });
    this.nextText = h('span', { class: 'ev-next' });
    this.nextBar = h('span', { class: 'ev-bar' }, [h('span')]);
    const flake = h('span', { class: 'ev-flake' });
    this.flake = flake;

    this.presentText = h('p', { class: 'ev-present-text', 'data-testid': 'season-present-text' });
    this.presentBtn = h('button', { class: 'buy-btn ev-present-btn', type: 'button', 'data-testid': 'season-present' }, ['Open']) as HTMLButtonElement;
    this.presentBtn.addEventListener('click', () => {
      if (this.controller.openSeasonPresent()) this.update();
    });
    const gift = h('span', { class: 'ev-gift' });
    this.gift = gift;

    this.track = h('div', { class: 'ev-track', 'data-testid': 'season-track' });
    this.bonusText = h('span', {});
    this.bonusBtn = h('button', { class: 'buy-btn', type: 'button', 'data-testid': 'season-bonus' }, ['Open gift box']) as HTMLButtonElement;
    this.bonusBtn.addEventListener('click', () => {
      if (this.controller.claimSeasonBonus()) this.update();
    });
    this.bonus = h('div', { class: 'ev-bonus' }, [this.bonusText, this.bonusBtn]);
    this.monsters = h('div', { class: 'ev-monsters' });
    this.prizes = h('div', { class: 'ev-prizes', 'data-testid': 'season-prizes' });
    this.nextReward = h('span', { class: 'ev-next-reward' });
    this.stats = h('p', { class: 'ev-stats' });

    this.hero = h('section', { class: 'ev-hero' }, [
      this.weather,
      h('div', { class: 'ev-head' }, [this.title, this.when]),
      this.lore,
      h('div', { class: 'ev-currency' }, [flake, h('div', {}, [this.total, this.nextText]), this.nextBar, this.nextReward]),
    ]);
    this.syncArt();
    // The painted art manifests load after the panel is built, so the icons are filled again once they arrive.
    onPaintedArtReady(() => this.syncArt());
    void loadPaintedFxDom().then(() => {
      // Rebuild track once FX manifests land so trail/aura previews appear.
      this.builtFor = '';
      this.build();
    });

    this.el = h('div', { class: 'ev-panel', 'data-testid': 'season-panel' }, [
      this.hero,
      h('section', { class: 'ev-present' }, [gift, h('div', { class: 'ev-present-body' }, [this.giftTitle, this.presentText]), this.presentBtn]),
      h('h4', { class: 'ev-section' }, ['Top prizes']),
      this.prizes,
      h('h4', { class: 'ev-section' }, ['Reward track']),
      this.track,
      this.bonus,
      h('h4', { class: 'ev-section' }, ['How to earn']),
      this.how,
      this.monsters,
      this.stats,
    ]);
  }

  /** Short line for the hub tile. */
  headline(): string {
    const sim = this.controller.sim;
    const season = activeSeasonEvent(Date.now());
    if (!season) return '';
    if (sim.seasonPresentReady) return `${season.event.gift.one.charAt(0).toUpperCase()}${season.event.gift.one.slice(1)} ready`;
    const claimable = season.event.milestones.some((_, i) => sim.seasonMilestoneReady(i)) || sim.seasonBonusReady > 0;
    if (claimable) return 'Reward ready';
    return `${formatNumber(sim.state.seasonEvent?.earned ?? 0)} ${season.event.currency.many}`;
  }

  /** True when something on the screen can be opened or claimed. */
  get ready(): boolean {
    const sim = this.controller.sim;
    const season = activeSeasonEvent(Date.now());
    if (!season) return false;
    return sim.seasonPresentReady || sim.seasonBonusReady > 0 || season.event.milestones.some((_, i) => sim.seasonMilestoneReady(i));
  }

  /** Banner, currency and gift art for the running event: painted when listed, drawn icons until then. */
  private syncArt(): void {
    const season = activeSeasonEvent(Date.now());
    const art = season?.event.art ?? { banner: 'banner', currency: 'snowflake', gift: 'present' };
    fillArtSlot(this.flake, 'season', art.currency, iconHtml(season?.event.currencyIcon ?? 'snowflake'));
    fillArtSlot(this.gift, 'season', art.gift, iconHtml(season?.event.currencyIcon === 'lantern' ? 'envelope' : 'gift'));
    const url = paintedUrl('season', art.banner);
    if (url) {
      // Absolute: a relative url() inside a custom property resolves against the stylesheet, not the page.
      this.hero.style.setProperty('--ev-banner', `url("${new URL(url, document.baseURI).href}")`);
      this.hero.classList.add('ev-hero--painted');
    } else {
      this.hero.style.removeProperty('--ev-banner');
      this.hero.classList.remove('ev-hero--painted');
    }
  }

  private rewardArt(reward: SeasonReward): El | null {
    if (reward.kind === 'trail') {
      const url = paintedTrailPreviewUrl(reward.id);
      if (!url) return null;
      const swatch = h('span', { class: 'ev-ms-art', 'aria-hidden': 'true' });
      const img = document.createElement('img');
      img.src = url;
      img.alt = '';
      img.draggable = false;
      swatch.append(img);
      return swatch;
    }
    if (reward.kind === 'cosmetic') {
      const def = getExclusiveCosmetic(reward.id);
      if (!def) return null;
      if (def.kind === 'profileBorder' && paintedUrl('cosmetics', def.id)) {
        const swatch = h('span', { class: 'ev-ms-art', 'aria-hidden': 'true' });
        fillArtSlot(swatch, 'cosmetics', def.id, '');
        return swatch;
      }
      const fxUrl = paintedCosmeticPreviewUrl(reward.id);
      if (!fxUrl) return null;
      const swatch = h('span', { class: 'ev-ms-art', 'aria-hidden': 'true' });
      const img = document.createElement('img');
      img.src = fxUrl;
      img.alt = '';
      img.draggable = false;
      swatch.append(img);
      return swatch;
    }
    return null;
  }

  private build(): void {
    const season = activeSeasonEvent(Date.now());
    if (!season || this.builtFor === season.id) return;
    this.builtFor = season.id;
    const ev = season.event;
    setText(this.title, season.name);
    setText(this.lore, ev.lore);
    this.el.dataset.event = season.id;
    this.weather.className = ev.weather === 'lanterns' ? 'ev-lanterns' : 'ev-snow';
    setText(this.giftTitle, `Daily ${ev.gift.one}`);
    const boss = getMonsterDef(ev.boss).name;
    const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
    this.how.replaceChildren(
      h('li', {}, [`${cap(ev.monstersName)} now and then take the place of ordinary ones in every realm.`]),
      h('li', {}, [`The ${boss} sometimes takes the place of a boss (never a Realm Guardian) and pays much more.`]),
      h('li', {}, [`Open the ${ev.gift.one} once a day.`]),
    );
    this.syncArt();
    this.milestones = season.event.milestones.map((m, i) => {
      const status = h('span', { class: 'ev-ms-status' });
      const claim = h('button', { class: 'buy-btn ev-ms-claim', type: 'button', 'data-testid': `season-claim-${i}` }, ['Claim']) as HTMLButtonElement;
      claim.addEventListener('click', () => {
        if (this.controller.claimSeasonMilestone(i)) this.update();
      });
      // A row on the track: the node on the rail with the amount, the reward's picture, its name, and Claim.
      const root = h('article', { class: 'ev-ms', 'data-testid': `season-milestone-${i}` }, [
        h('span', { class: 'ev-ms-node' }, [formatNumber(m.at)]),
        this.rewardIcon(m.rewards),
        h('div', { class: 'ev-ms-body' }, [h('b', {}, [m.rewards.map(describeSeasonReward).join(' + ')]), status]),
        claim,
      ]);
      const prizeReward = m.rewards.find(isPrize);
      const prize = prizeReward
        ? h('div', { class: 'ev-prize', 'data-testid': `season-prize-${i}` }, [
            this.rewardIcon([prizeReward], 'ev-prize-art'),
            h('b', {}, [describeSeasonReward(prizeReward).replace(/ \(.*\)$/, '')]),
            h('span', { class: 'ev-prize-at' }, [`${formatNumber(m.at)} ${season.event.currency.many}`]),
          ])
        : null;
      return { root, status, claim, prize };
    });
    this.prizes.replaceChildren(...this.milestones.map((m) => m.prize).filter((p): p is El => !!p));
    this.track.replaceChildren(...this.milestones.map((m) => m.root));
    this.monsters.replaceChildren(
      ...[...season.event.monsters, season.event.boss].map((id) => {
        const def = getMonsterDef(id);
        const art = h('div', { class: 'monster-portrait ev-mon-art', role: 'img', 'aria-label': def.name });
        setMonsterPortrait(art, id);
        return h('div', { class: `ev-mon${def.isBoss ? ' ev-mon--boss' : ''}` }, [
          h('span', { class: 'ev-mon-frame' }, [art]),
          h('b', {}, [def.name]),
          h('span', {}, [def.isBoss ? 'Boss · pays the most' : def.lore]),
        ]);
      }),
    );
  }

  /** A small picture for a reward: its painted art for trails and cosmetics, else a crystal, key or crown icon. */
  private rewardIcon(rewards: SeasonReward[], cls = 'ev-ms-icon'): El {
    const art = rewards.map((r) => this.rewardArt(r)).find(Boolean);
    if (art) {
      art.className = `${cls} ev-ms-art`;
      return art;
    }
    const first = rewards[0];
    const name = first?.kind === 'keys' ? 'key' : first?.kind === 'title' ? 'flag' : 'crystal';
    return h('span', { class: `${cls} ev-ms-icon--${name}`, 'aria-hidden': 'true' }, [icon(name, 'icon')]);
  }

  update(): void {
    const season = activeSeasonEvent(Date.now());
    if (!season) return;
    this.build();
    const sim = this.controller.sim;
    const progress = sim.seasonProgress();
    const earned = progress?.earned ?? 0;
    const { one, many } = season.event.currency;
    const left = seasonEnd(season) - Date.now();
    setText(this.when, left > DAY_MS ? `${Math.ceil(left / DAY_MS)} days left · ends ${formatDay(season.endsOn)}` : `Ends in ${formatDuration(Math.max(0, Math.ceil(left / 1000)))}`);
    setText(this.total, `${formatNumber(earned)} ${earned === 1 ? one : many}`);
    const next = season.event.milestones.find((m) => earned < m.at);
    const prevAt = [...season.event.milestones].reverse().find((m) => earned >= m.at)?.at ?? 0;
    setText(this.nextReward, next ? `Next: ${next.rewards.map(describeSeasonReward).join(' + ')}` : '');
    if (next) {
      setText(this.nextText, `${formatNumber(next.at - earned)} to the next reward`);
      (this.nextBar.firstChild as El).style.transform = `scaleX(${((earned - prevAt) / (next.at - prevAt)).toFixed(3)})`;
    } else {
      const every = season.event.bonusEvery;
      const last = season.event.milestones[season.event.milestones.length - 1]?.at ?? 0;
      const into = (earned - last) % every;
      setText(this.nextText, `Track complete. ${every - into} more for the next gift box`);
      (this.nextBar.firstChild as El).style.transform = `scaleX(${(into / every).toFixed(3)})`;
    }

    if (sim.seasonPresentReady) {
      setText(this.presentText, `${sim.cfg.season.presentReward} ${many} and ${sim.cfg.season.presentCrystals} Realm Crystals, once a day.`);
      this.presentBtn.disabled = false;
      setText(this.presentBtn, 'Open');
      setClass(this.presentBtn, 'buy-btn--ready', true);
    } else {
      const midnight = Math.ceil(Date.now() / DAY_MS) * DAY_MS;
      setText(this.presentText, `Opened today. The next one is ready in ${formatDuration(Math.ceil((midnight - Date.now()) / 1000))}.`);
      this.presentBtn.disabled = true;
      setText(this.presentBtn, 'Opened');
      setClass(this.presentBtn, 'buy-btn--ready', false);
    }

    season.event.milestones.forEach((m, i) => {
      const refs = this.milestones[i];
      if (!refs) return;
      const claimed = progress?.claimed.includes(i) ?? false;
      const ready = sim.seasonMilestoneReady(i);
      setText(refs.status, claimed ? 'Claimed' : ready ? 'Ready to claim' : `${formatNumber(Math.max(0, m.at - earned))} more ${many}`);
      refs.claim.hidden = !ready;
      setClass(refs.root, 'ev-ms--claimed', claimed);
      setClass(refs.root, 'ev-ms--ready', ready);
      setClass(refs.root, 'ev-ms--reached', earned >= m.at);
      setClass(refs.root, 'ev-ms--next', m === next);
      if (refs.prize) {
        setClass(refs.prize, 'ev-prize--won', claimed);
        setClass(refs.prize, 'ev-prize--ready', ready);
      }
    });

    const boxes = sim.seasonBonusReady;
    const complete = !next;
    this.bonus.hidden = !complete;
    setText(this.bonusText, boxes > 0 ? `${boxes} gift box${boxes === 1 ? '' : 'es'} ready: ${sim.cfg.season.bonusCrystals} Realm Crystals and a key each.` : `Every ${season.event.bonusEvery} more ${many} adds a gift box.`);
    this.bonusBtn.hidden = boxes <= 0;
    const ev = season.event;
    setText(this.stats, `${progress?.monstersDefeated ?? 0} ${ev.monstersName} and ${progress?.bossesDefeated ?? 0} ${getMonsterDef(ev.boss).name} defeated · ${progress?.presentsOpened ?? 0} ${ev.gift.many} opened`);
  }
}

function iconHtml(name: 'snowflake' | 'gift' | 'lantern' | 'envelope'): string {
  return icon(name, 'icon').innerHTML;
}
