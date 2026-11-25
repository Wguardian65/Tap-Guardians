import { getArcadeDef, type ArcadeKind } from '../content/arcade';
import { OrbRush, PerfectStrike, RuneEcho, RUNE_ECHO, type ArcadeRound, type Orb } from '../arcade/games';
import { formatNumber } from '../core/format';
import type { GameController } from '../game/GameController';
import { h, setClass, setText, type El } from './dom';

const RUNE_GLYPHS = ['\u25B2', '\u25CF', '\u25A0', '\u25C6'];

interface Session {
  kind: ArcadeKind;
  round: ArcadeRound;
  update(): void;
  cashOut(): void;
}

/** Full-screen modal that runs one mini-game round at a time and pays out through the controller. */
export class ArcadeOverlay {
  readonly el: El;
  private controller: GameController;
  private title: El;
  private score: El;
  private stage: El;
  private hint: El;
  private finishBtn: HTMLButtonElement;
  private closeBtn: HTMLButtonElement;
  private session: Session | null = null;
  private raf = 0;
  private last = 0;
  private result: El | null = null;

  constructor(controller: GameController) {
    this.controller = controller;
    this.title = h('h2', {});
    this.score = h('span', { class: 'arcade-score', 'data-testid': 'arcade-score' });
    this.stage = h('div', { class: 'arcade-stage', 'data-testid': 'arcade-stage' });
    this.hint = h('p', { class: 'arcade-hint', 'data-testid': 'arcade-hint' });
    this.finishBtn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'arcade-finish' }, ['Finish early and collect']) as HTMLButtonElement;
    this.closeBtn = h('button', { class: 'text-btn', type: 'button', 'data-testid': 'arcade-close' }, ['Close']) as HTMLButtonElement;
    const dialog = h('div', { class: 'dialog arcade-dialog', role: 'dialog', 'aria-modal': 'true' }, [
      h('div', { class: 'dialog-head' }, [this.title, this.score]),
      h('div', { class: 'dialog-body' }, [this.hint, this.stage]),
      h('div', { class: 'dialog-actions' }, [this.closeBtn, this.finishBtn]),
    ]);
    this.el = h('div', { class: 'modal arcade-modal', hidden: '', 'data-testid': 'arcade-modal' }, [dialog]);
    this.el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      controller.audio.unlock();
    });
    this.finishBtn.addEventListener('click', () => this.session?.cashOut());
    this.closeBtn.addEventListener('click', () => this.close());
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.el.hidden) this.close();
    });
  }

  get isOpen(): boolean {
    return !this.el.hidden;
  }

  /** The energy must already be spent via controller.startArcade. */
  open(kind: ArcadeKind): void {
    const def = getArcadeDef(kind);
    if (!def) return;
    this.result = null;
    setText(this.title, def.name);
    setText(this.hint, def.howTo);
    this.stage.replaceChildren();
    this.stage.className = `arcade-stage arcade-stage--${kind}`;
    this.finishBtn.hidden = false;
    this.closeBtn.hidden = true;
    this.session = kind === 'orbs' ? this.buildOrbs() : kind === 'runes' ? this.buildRunes() : this.buildStrike();
    this.el.hidden = false;
    this.last = performance.now();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  /** Closing mid-game collects whatever has been earned so far. */
  close(): void {
    if (this.session) this.session.cashOut();
    cancelAnimationFrame(this.raf);
    this.session = null;
    this.el.hidden = true;
  }

  private frame(now: number): void {
    const session = this.session;
    if (!session) return;
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    session.round.update(dt);
    session.update();
    setText(this.score, session.round.scoreLabel());
    if (session.round.done) {
      session.cashOut();
      return;
    }
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  private finish(kind: ArcadeKind, round: ArcadeRound): void {
    if (!this.session) return;
    this.session = null;
    cancelAnimationFrame(this.raf);
    const c = this.controller;
    const reward = c.finishArcade(kind, round.perf());
    const notation = c.sim.state.settings.notation;
    const again = c.sim.canStartArcade();
    const playAgain = h('button', { class: 'buy-btn', type: 'button', 'data-testid': 'arcade-again' }, [again ? 'Play again' : 'Out of energy']) as HTMLButtonElement;
    playAgain.disabled = !again;
    playAgain.addEventListener('click', () => {
      if (c.startArcade(kind)) this.open(kind);
    });
    this.result = h('div', { class: 'arcade-result', 'data-testid': 'arcade-result' }, [
      h('p', { class: 'arcade-grade' }, [`${Math.round(reward.perf * 100)}%`]),
      h('p', {}, [round.scoreLabel()]),
      h('p', { class: 'arcade-pay' }, [`+${formatNumber(reward.gold, { notation })} gold${reward.crystals ? `, +${reward.crystals} Realm Crystal${reward.crystals > 1 ? 's' : ''}` : ''}`]),
      reward.newBest ? h('p', { class: 'arcade-newbest' }, ['New personal best']) : h('span'),
      playAgain,
    ]);
    this.stage.replaceChildren(this.result);
    this.stage.className = 'arcade-stage arcade-stage--done';
    setText(this.hint, 'Round complete.');
    this.finishBtn.hidden = true;
    this.closeBtn.hidden = false;
  }

  private buildOrbs(): Session {
    const round = new OrbRush();
    const field = h('div', { class: 'orb-field', 'data-testid': 'orb-field' });
    this.stage.append(field);
    const nodes = new Map<number, HTMLButtonElement>();
    const timer = h('div', { class: 'orb-timer' }, [h('span')]);
    this.stage.prepend(timer);
    const bar = timer.firstElementChild as HTMLElement;
    field.addEventListener('pointerdown', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-orb]');
      if (!btn) return;
      e.preventDefault();
      const id = Number(btn.dataset.orb);
      const points = round.tap(id);
      if (points === null) return;
      this.controller.audio.play(points > 0 ? 'coin' : 'denied');
      btn.remove();
      nodes.delete(id);
      const pop = h('span', { class: `orb-pop${points < 0 ? ' orb-pop--bad' : ''}`, style: `left:${btn.style.left};top:${btn.style.top}` }, [points > 0 ? `+${points}` : `${points}`]);
      field.append(pop);
      window.setTimeout(() => pop.remove(), 500);
    });
    const sync = (orb: Orb) => {
      let node = nodes.get(orb.id);
      if (!node) {
        node = h('button', { class: `orb orb--${orb.kind}`, type: 'button', 'data-orb': String(orb.id), 'aria-label': orb.kind === 'bomb' ? 'Bomb' : 'Orb' }) as HTMLButtonElement;
        node.style.left = `${orb.x * 100}%`;
        node.style.top = `${orb.y * 100}%`;
        nodes.set(orb.id, node);
        field.append(node);
      }
      node.style.setProperty('--life', String(Math.max(0, orb.life / orb.maxLife)));
    };
    return {
      kind: 'orbs',
      round,
      update: () => {
        const alive = new Set<number>();
        for (const orb of round.orbs) {
          alive.add(orb.id);
          sync(orb);
        }
        for (const [id, node] of nodes) {
          if (!alive.has(id)) {
            node.remove();
            nodes.delete(id);
          }
        }
        bar.style.width = `${(round.timeLeft / 20) * 100}%`;
      },
      cashOut: () => this.finish('orbs', round),
    };
  }

  private buildRunes(): Session {
    const round = new RuneEcho();
    const status = h('p', { class: 'rune-status', 'data-testid': 'rune-status' });
    const grid = h('div', { class: 'rune-grid' });
    const buttons: HTMLButtonElement[] = [];
    for (let i = 0; i < RUNE_ECHO.runes; i++) {
      const b = h('button', { class: `rune rune--${i}`, type: 'button', 'data-rune': String(i), 'data-testid': `rune-${i}`, 'aria-label': `Rune ${i + 1}` }, [RUNE_GLYPHS[i]]) as HTMLButtonElement;
      buttons.push(b);
      grid.append(b);
    }
    this.stage.append(status, grid);
    grid.addEventListener('pointerdown', (e) => {
      const btn = (e.target as El).closest<HTMLButtonElement>('button[data-rune]');
      if (!btn) return;
      e.preventDefault();
      const rune = Number(btn.dataset.rune);
      const ok = round.press(rune);
      if (ok === null) return;
      this.controller.audio.play(ok ? 'ui' : 'denied');
      btn.classList.add('rune--pressed');
      window.setTimeout(() => btn.classList.remove('rune--pressed'), 160);
    });
    return {
      kind: 'runes',
      round,
      update: () => {
        buttons.forEach((b, i) => setClass(b, 'rune--lit', round.lit === i));
        setClass(grid, 'rune-grid--locked', round.phase !== 'input');
        setText(
          status,
          round.phase === 'input' ? `Your turn: repeat all ${round.roundLength}` : round.phase === 'done' ? (round.failed ? 'Wrong rune' : 'Perfect memory') : `Round ${round.round}. Watch closely`,
        );
      },
      cashOut: () => {
        round.finish();
        this.finish('runes', round);
      },
    };
  }

  private buildStrike(): Session {
    const round = new PerfectStrike();
    const track = h('div', { class: 'strike-track', 'data-testid': 'strike-track' });
    const zone = h('div', { class: 'strike-zone' }, [h('div', { class: 'strike-core' })]);
    const marker = h('div', { class: 'strike-marker' });
    track.append(zone, marker);
    const grade = h('p', { class: 'strike-grade', 'data-testid': 'strike-grade' }, ['Ready']);
    const attempts = h('p', { class: 'strike-attempts' });
    const btn = h('button', { class: 'strike-btn', type: 'button', 'data-testid': 'strike-btn' }, ['STRIKE']) as HTMLButtonElement;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const g = round.strike();
      if (!g) return;
      this.controller.audio.play(g === 'miss' ? 'denied' : g === 'perfect' ? 'crit' : 'hit');
      setText(grade, g === 'perfect' ? 'Perfect' : g === 'good' ? 'Good' : g === 'ok' ? 'Glancing' : 'Missed');
      grade.dataset.grade = g;
    });
    this.stage.append(grade, track, attempts, btn);
    return {
      kind: 'strike',
      round,
      update: () => {
        const w = round.zoneHalfWidth * 2 * 100;
        zone.style.left = `${round.zoneCenter * 100 - w / 2}%`;
        zone.style.width = `${w}%`;
        marker.style.left = `${round.position * 100}%`;
        setText(attempts, `Swing ${Math.min(round.attempt + 1, 8)} of 8`);
      },
      cashOut: () => {
        round.finish();
        this.finish('strike', round);
      },
    };
  }
}
