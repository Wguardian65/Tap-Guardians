import { describe, expect, it, vi } from 'vitest';
import { guardFrame } from '../../src/core/loopGuard';
import { PointerWatchdog } from '../../src/input/PointerWatchdog';

describe('guardFrame', () => {
  it('keeps the loop alive when a frame throws, and reports it', () => {
    const seen: number[] = [];
    const step = vi.fn((time: number) => {
      if (time === 2) throw new Error('boom');
      seen.push(time);
    });
    const errors: number[] = [];
    const guarded = guardFrame(step, (_e, count) => errors.push(count));
    for (const t of [1, 2, 3, 2, 4]) expect(() => guarded(t, 16)).not.toThrow();
    expect(seen).toEqual([1, 3, 4]);
    expect(errors).toEqual([1, 2]);
  });
});

interface FakePointer {
  id: number;
  x: number;
  y: number;
  isDown: boolean;
  active: boolean;
  wasTouch: boolean;
  buttons: number;
  primaryDown: boolean;
  wasCanceled: boolean;
}

function pointer(id: number, over: Partial<FakePointer> = {}): FakePointer {
  return { id, x: 10, y: 10, isDown: false, active: false, wasTouch: true, buttons: 0, primaryDown: false, wasCanceled: false, ...over };
}

function setup(pointers: FakePointer[]) {
  const root = new EventTarget();
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const dog = new PointerWatchdog({ manager: { pointers } } as never, root, doc);
  const touch = (type: string, count: number) => root.dispatchEvent(Object.assign(new Event(type), { touches: { length: count } }));
  return { root, doc, dog, touch };
}

describe('PointerWatchdog', () => {
  it('releases a pointer held with no finger on the screen', () => {
    const p = pointer(1, { isDown: true, active: true });
    const { dog, touch } = setup([pointer(0), p]);
    touch('touchstart', 1);
    touch('touchend', 0);
    dog.update(1000);
    dog.update(1100);
    expect(p.isDown).toBe(true);
    dog.update(1300);
    expect(p.isDown).toBe(false);
    expect(p.active).toBe(false);
    expect(dog.releases).toBe(1);
  });

  it('leaves a finger that is genuinely held, until it has sat still for a long while', () => {
    const p = pointer(1, { isDown: true, active: true });
    const { dog, touch } = setup([p]);
    touch('touchstart', 1);
    dog.update(0);
    dog.update(2000);
    expect(p.isDown).toBe(true);
    dog.update(2600);
    expect(p.isDown).toBe(false);
  });

  it('does not release a finger that keeps moving', () => {
    const p = pointer(1, { isDown: true, active: true });
    const { dog, touch } = setup([p]);
    touch('touchstart', 1);
    for (let t = 0; t < 10000; t += 500) {
      p.x += 3;
      dog.update(t);
    }
    expect(p.isDown).toBe(true);
    expect(dog.releases).toBe(0);
  });

  it('frees every touch pointer when the page is hidden or loses focus', () => {
    const ps = [pointer(1, { isDown: true, active: true }), pointer(2, { isDown: true, active: true }), pointer(3, { active: true })];
    const { doc, root, dog } = setup(ps);
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(ps.every((p) => !p.isDown && !p.active)).toBe(true);
    ps[0].isDown = ps[0].active = true;
    root.dispatchEvent(new Event('blur'));
    expect(ps[0].active).toBe(false);
    expect(dog.releases).toBeGreaterThanOrEqual(4);
  });

  it('never touches the mouse pointer', () => {
    const mouse = pointer(0, { isDown: true, active: true, wasTouch: false });
    const { dog, root } = setup([mouse]);
    root.dispatchEvent(new Event('blur'));
    dog.update(0);
    dog.update(99999);
    expect(mouse.isDown).toBe(true);
  });
});
