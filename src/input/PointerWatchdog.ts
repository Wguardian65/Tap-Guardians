import type Phaser from 'phaser';

/** A finger that has not moved for this long while "down" is treated as lost. Taps last well under a second. */
const STUCK_AFTER_MS = 2500;

/** With no finger on the screen at all, a pointer still held is certainly orphaned. */
const ORPHAN_AFTER_MS = 200;

/**
 * Phaser hands each touch to a free pointer and drops the touch when none is free. If a touchend
 * is ever missed (system gesture, notification shade, tab switch, a node removed mid-touch) the
 * pointer stays "down" forever and eventually every pointer is used up, so taps stop registering.
 * This releases pointers that are down without a matching touch, and all of them when the page
 * loses focus.
 */
export class PointerWatchdog {
  private readonly manager: Phaser.Input.InputPlugin;
  private readonly seen = new Map<number, { x: number; y: number; since: number }>();
  private released = 0;
  private fingers = 0;
  private readonly cleanup: (() => void)[] = [];

  constructor(manager: Phaser.Input.InputPlugin, root: EventTarget = window, doc: EventTarget & { hidden: boolean } = document) {
    this.manager = manager;
    const releaseAll = () => this.releaseAll();
    const onVisibility = () => {
      if (doc.hidden) this.releaseAll();
    };
    const onTouch = (e: Event) => {
      this.fingers = (e as TouchEvent).touches.length;
    };
    root.addEventListener('blur', releaseAll);
    root.addEventListener('pagehide', releaseAll);
    doc.addEventListener('visibilitychange', onVisibility);
    for (const type of ['touchstart', 'touchend', 'touchcancel'] as const) root.addEventListener(type, onTouch, { passive: true, capture: true });
    this.cleanup.push(
      () => root.removeEventListener('blur', releaseAll),
      () => root.removeEventListener('pagehide', releaseAll),
      () => doc.removeEventListener('visibilitychange', onVisibility),
      () => {
        for (const type of ['touchstart', 'touchend', 'touchcancel'] as const) root.removeEventListener(type, onTouch, { capture: true });
      },
    );
  }

  /** Number of pointers that had to be force-released so far. */
  get releases(): number {
    return this.released;
  }

  update(now: number): void {
    for (const pointer of this.manager.manager.pointers) {
      if (!pointer.wasTouch || !pointer.isDown) {
        this.seen.delete(pointer.id);
        continue;
      }
      const prev = this.seen.get(pointer.id);
      if (!prev || prev.x !== pointer.x || prev.y !== pointer.y) {
        this.seen.set(pointer.id, { x: pointer.x, y: pointer.y, since: now });
      } else if (now - prev.since > (this.fingers === 0 ? ORPHAN_AFTER_MS : STUCK_AFTER_MS)) {
        this.release(pointer);
      }
    }
  }

  releaseAll(): void {
    for (const pointer of this.manager.manager.pointers) if (pointer.wasTouch && (pointer.isDown || pointer.active)) this.release(pointer);
  }

  destroy(): void {
    for (const fn of this.cleanup) fn();
    this.cleanup.length = 0;
  }

  private release(pointer: Phaser.Input.Pointer): void {
    pointer.buttons = 0;
    pointer.primaryDown = false;
    pointer.isDown = false;
    pointer.active = false;
    pointer.wasCanceled = true;
    this.seen.delete(pointer.id);
    this.released++;
  }
}
