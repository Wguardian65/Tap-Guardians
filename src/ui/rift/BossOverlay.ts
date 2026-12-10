import type { RiftSimulation } from '../../simulation/RiftSimulation';
import { activeMech, litNow, runeDrawSeconds, type RiftInput, type RiftMech } from '../../simulation/rift/mechanics';
import { h, setClass, setText, type El } from '../dom';

const ARROW: Record<string, string> = { U: '↑', D: '↓', L: '←', R: '→' };
const PHASES = ['The Seal', 'The Mirror', 'The Storm', 'The Brood', 'The Choir'];
/** Gear and skull spots: top, right, bottom, left. */
const SEAT = [
  { x: 0.5, y: 0.12 },
  { x: 0.82, y: 0.5 },
  { x: 0.5, y: 0.82 },
  { x: 0.18, y: 0.5 },
];

/**
 * The hands-on layer of a Rift Boss fight, drawn over the battle: glyphs, twins, the beat ring, eggs, gears,
 * skulls, runes, heat orbs and the serpent's strike sides. It reads the mechanic's state every frame and sends
 * inputs back through `riftInput`. Structure is rebuilt only when the mechanic's shape changes.
 */
export class BossOverlay {
  readonly el: El;
  private key = '';
  private label: El;
  private parts: El[] = [];
  private extra: El | null = null;
  /** Void Weaver: strokes entered so far, and the swipe being drawn. */
  private runeBuf = '';
  private runeKey = '';
  private swipe: { x: number; y: number; dir: string } | null = null;

  constructor() {
    this.el = h('div', { class: 'rift-mech hidden', 'data-testid': 'rift-mech' });
    this.label = h('div', { class: 'rift-mech-label' });
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  clear(): void {
    this.key = '';
    this.el.replaceChildren();
    setClass(this.el, 'hidden', true);
  }

  flash(result: 'hit' | 'miss' | 'open'): void {
    this.el.classList.remove('flash-hit', 'flash-miss', 'flash-open');
    void this.el.offsetWidth;
    this.el.classList.add(`flash-${result}`);
  }

  render(rift: RiftSimulation): void {
    const outer = rift.riftMech as RiftMech | null;
    const m = rift.state.monster;
    const show = !!outer && !!m && outer.uid === m.uid && m.phase === 'alive' && !rift.run.choice && !rift.run.over;
    setClass(this.el, 'hidden', !show);
    if (!show || !outer) {
      if (this.key) this.clear();
      return;
    }
    const mech = activeMech(outer);
    const sovereign = outer.kind === 'sovereign' ? `Phase ${outer.phase + 1}/5 · ${PHASES[outer.phase]} · ` : '';
    const send = (input: RiftInput) => rift.riftInput(input);
    this.el.dataset.kind = mech.kind;
    switch (mech.kind) {
      case 'glyph': {
        const key = `glyph-${mech.uid}-${mech.phase}-${mech.glyphs.map((g) => `${g.x.toFixed(3)},${g.y.toFixed(3)}`).join(';')}`;
        if (this.rebuild(key)) {
          this.parts = mech.phase === 'show' ? mech.glyphs.map((g, i) => this.spot('rift-glyph', g, String(i + 1), `rift-glyph-${i}`, () => send({ kind: 'glyph', index: i }))) : [];
          this.mount();
        }
        this.el.dataset.phase = mech.phase;
        setText(this.label, sovereign + (mech.phase === 'show' ? 'Tap the glyphs in order' : mech.phase === 'open' ? 'Guard broken! Attack!' : mech.phase === 'shielded' ? 'Wrong glyph: shielded' : 'Watch for the glyphs…'));
        this.parts.forEach((el, i) => setClass(el, 'done', i < mech.next));
        return;
      }
      case 'twins': {
        if (this.rebuild(`twins-${mech.uid}`)) {
          this.parts = [0, 1].map((side) => this.button(`rift-twin rift-twin--${side ? 'right' : 'left'}`, [h('span', { class: 'rift-twin-face' })], `rift-twin-${side}`, () => send({ kind: 'twin', side })));
          this.mount();
        }
        setText(this.label, sovereign + 'Strike the real twin. The fake flickers.');
        const flicker = rift.runSeconds % mech.flickerEvery < 0.16;
        this.parts.forEach((el, side) => {
          setClass(el, 'shuffling', mech.shuffling > 0);
          setClass(el, 'flicker', mech.shuffling <= 0 && side !== mech.real && flicker);
        });
        return;
      }
      case 'storm': {
        if (this.rebuild(`storm-${mech.uid}`)) {
          this.extra = h('span', { class: 'rift-beat-ring' });
          this.parts = [this.button('rift-beat', [this.extra, h('span', { class: 'rift-beat-core' }, ['STRIKE'])], 'rift-beat', () => send({ kind: 'beat' }))];
          this.mount();
        }
        setText(this.label, sovereign + 'Strike as the ring closes. Off-beat strikes heal it.');
        this.extra?.style.setProperty('--p', Math.max(0, Math.min(1, rift.beatIn / mech.period)).toFixed(3));
        setClass(this.parts[0], 'stunned', mech.stun > 0);
        return;
      }
      case 'hive': {
        const key = `hive-${mech.uid}-${mech.eggs.map((e) => e.id).join(',')}`;
        if (this.rebuild(key)) {
          this.parts = mech.eggs.map((e) => this.spot('rift-egg', e, '', `rift-egg-${e.id}`, () => send({ kind: 'egg', id: e.id })));
          this.mount();
        }
        setText(this.label, sovereign + (mech.eggs.length ? `Pop the eggs before they hatch (${mech.eggs.length})` : 'No eggs: she is open! Attack!'));
        this.el.dataset.phase = mech.eggs.length ? 'guard' : 'open';
        mech.eggs.forEach((e, i) => {
          const el = this.parts[i];
          if (!el) return;
          el.style.setProperty('--p', Math.max(0, e.left / e.max).toFixed(3));
          setText(el, mech.need > 1 ? String(mech.need - e.hits) : '');
          setClass(el, 'urgent', e.left < 1);
        });
        return;
      }
      case 'sequence': {
        const choir = mech.variant === 'choir';
        if (this.rebuild(`seq-${mech.uid}-${mech.variant}`)) {
          this.parts = SEAT.map((p, i) => this.spot(choir ? 'rift-skull' : 'rift-gear', p, '', `rift-gear-${i}`, () => send({ kind: 'gear', index: i })));
          this.mount();
        }
        const lit = litNow(mech);
        this.parts.forEach((el, i) => {
          setClass(el, 'lit', lit === i);
          setClass(el, 'idle', mech.phase !== 'input');
        });
        this.el.dataset.phase = mech.phase;
        const misses = choir ? ` · misses ${mech.mistakes}/${mech.maxMisses}` : '';
        const what = choir ? 'skulls' : 'gears';
        setText(
          this.label,
          sovereign +
            (mech.phase === 'show'
              ? `Watch the ${what}…${misses}`
              : mech.phase === 'input'
                ? `Repeat it: ${mech.next}/${mech.pattern.length}${misses}`
                : mech.phase === 'open'
                  ? `${choir ? 'The choir falters' : 'Core open'}! Attack!${misses}`
                  : `Wrong ${choir ? 'note' : 'gear'}${misses}`),
        );
        return;
      }
      case 'rune': {
        if (this.rebuild(`rune-${mech.uid}`)) {
          this.extra = h('div', { class: 'rift-rune' });
          const pad = h('div', { class: 'rift-rune-pad' }, (['U', 'L', 'R', 'D'] as const).map((d) => this.button(`rift-arrow rift-arrow--${d}`, [ARROW[d]], `rift-arrow-${d}`, () => this.runeStroke(rift, d))));
          const zone = h('div', { class: 'rift-swipe', 'data-testid': 'rift-swipe' });
          this.bindSwipe(zone, rift);
          this.parts = [zone, this.extra, pad];
          this.mount();
        }
        const runeKey = `${mech.rune}-${mech.phase}`;
        if (runeKey !== this.runeKey) {
          this.runeKey = runeKey;
          this.runeBuf = '';
        }
        this.el.dataset.phase = mech.phase;
        const shown = mech.phase === 'draw' ? mech.rune.slice(0, Math.min(mech.rune.length, Math.floor((mech.t / runeDrawSeconds(mech)) * (mech.rune.length + 1)))) : mech.phase === 'input' ? this.runeBuf : mech.rune;
        if (this.extra) setText(this.extra, shown.split('').map((d) => ARROW[d]).join(' ') || '·');
        setText(
          this.label,
          sovereign +
            (mech.phase === 'draw' ? 'Watch the rune…' : mech.phase === 'input' ? `Swipe it (or tap the arrows): ${this.runeBuf.length}/${mech.rune.length}` : mech.phase === 'open' ? 'Shield broken! Attack!' : 'Wrong rune: shielded'),
        );
        return;
      }
      case 'frost': {
        const key = `frost-${mech.uid}-${mech.orb ? `${mech.orb.x.toFixed(3)}` : 'none'}-${mech.frozen > 0}`;
        if (this.rebuild(key)) {
          const parts: El[] = [];
          if (mech.frozen > 0) parts.push(this.button('rift-mash', ['MASH!', h('small', { class: 'rift-mash-left' })], 'rift-mash', () => send({ kind: 'mash' })));
          else if (mech.orb) parts.push(this.spot('rift-orb', mech.orb, '', 'rift-orb', () => send({ kind: 'orb' })));
          this.parts = parts;
          this.mount();
        }
        const pips = '●'.repeat(mech.armour) + '○'.repeat(3 - mech.armour);
        this.el.dataset.phase = mech.frozen > 0 ? 'frozen' : mech.armour === 0 ? 'open' : 'guard';
        setText(this.label, sovereign + (mech.frozen > 0 ? 'Frozen! Mash to break free' : mech.armour === 0 ? 'Armour melted! Attack!' : `Armour ${pips} · tap the heat orbs`));
        const left = this.parts[0]?.querySelector('.rift-mash-left');
        if (left) setText(left as El, String(mech.mash));
        return;
      }
      case 'serpent': {
        const glyph = mech.glyph;
        const key = `serpent-${mech.uid}-${glyph ? `g${glyph.phase}-${glyph.glyphs.map((g) => g.x.toFixed(3)).join(',')}` : 'strike'}`;
        if (this.rebuild(key)) {
          if (glyph && glyph.phase === 'show') this.parts = glyph.glyphs.map((g, i) => this.spot('rift-glyph', g, String(i + 1), `rift-glyph-${i}`, () => send({ kind: 'glyph', index: i })));
          else if (glyph) this.parts = [];
          else this.parts = [0, 1].map((side) => this.button(`rift-side rift-side--${side ? 'right' : 'left'}`, [], `rift-side-${side}`, () => send({ kind: 'side', side })));
          this.mount();
        }
        if (glyph) {
          this.parts.forEach((el, i) => setClass(el, 'done', i < glyph.next));
          setText(this.label, sovereign + (glyph.phase === 'show' ? 'Glyphs! Tap them in order' : glyph.phase === 'open' ? 'Exposed! Attack!' : 'The serpent coils…'));
          return;
        }
        this.parts.forEach((el, side) => {
          setClass(el, 'danger', mech.side === side);
          setClass(el, 'safe', mech.side !== null && mech.side !== side && mech.safe);
        });
        this.el.dataset.phase = mech.counter > 0 ? 'open' : 'guard';
        setText(this.label, sovereign + (mech.counter > 0 ? 'Dodged! Counter now!' : mech.side !== null ? 'It strikes the bright side: tap the dark side!' : 'Watch for the strike…'));
        return;
      }
    }
  }

  private rebuild(key: string): boolean {
    if (key === this.key) return false;
    this.key = key;
    return true;
  }

  private mount(): void {
    this.el.replaceChildren(this.label, ...this.parts);
  }

  private button(cls: string, children: (El | string)[], testid: string, onPress: () => void): El {
    const b = h('button', { class: cls, type: 'button', 'data-testid': testid }, children);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onPress();
    });
    return b;
  }

  private spot(cls: string, p: { x: number; y: number }, text: string, testid: string, onPress: () => void): El {
    const b = this.button(cls, text ? [text] : [], testid, onPress);
    b.style.left = `${p.x * 100}%`;
    b.style.top = `${p.y * 100}%`;
    return b;
  }

  private runeStroke(rift: RiftSimulation, dir: string): void {
    const mech = rift.riftMech ? activeMech(rift.riftMech as RiftMech) : null;
    if (!mech || mech.kind !== 'rune' || mech.phase !== 'input') return;
    if (this.runeBuf.endsWith(dir)) return;
    this.runeBuf += dir;
    if (this.runeBuf.length >= mech.rune.length) {
      const dirs = this.runeBuf;
      this.runeBuf = '';
      rift.riftInput({ kind: 'rune', dirs });
    }
  }

  /** Turns a swipe into strokes: each long, straight stretch in a new direction is one stroke. */
  private bindSwipe(zone: El, rift: RiftSimulation): void {
    const step = 26;
    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      zone.setPointerCapture?.(e.pointerId);
      this.swipe = { x: e.clientX, y: e.clientY, dir: '' };
    });
    zone.addEventListener('pointermove', (e) => {
      const s = this.swipe;
      if (!s) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (Math.hypot(dx, dy) < step) return;
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : dy > 0 ? 'D' : 'U';
      s.x = e.clientX;
      s.y = e.clientY;
      if (dir !== s.dir) {
        s.dir = dir;
        this.runeStroke(rift, dir);
      }
    });
    const end = () => (this.swipe = null);
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }
}
