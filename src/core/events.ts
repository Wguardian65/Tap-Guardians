type Handler<T> = (payload: T) => void;

/** Minimal typed event emitter used to decouple simulation, rendering and UI. */
export class Emitter<Events extends object> {
  private handlers: { [K in keyof Events]?: Set<Handler<Events[K]>> } = {};

  on<K extends keyof Events>(event: K, handler: Handler<Events[K]>): () => void {
    let set = this.handlers[event];
    if (!set) {
      set = new Set();
      this.handlers[event] = set;
    }
    set.add(handler);
    return () => this.off(event, handler);
  }

  off<K extends keyof Events>(event: K, handler: Handler<Events[K]>): void {
    this.handlers[event]?.delete(handler);
  }

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    const set = this.handlers[event];
    if (!set) return;
    for (const handler of [...set]) {
      // One misbehaving listener must not abort the rest, or leave the simulation half-way through a change.
      try {
        handler(payload);
      } catch (error) {
        console.error(`Event handler for "${String(event)}" failed`, error);
      }
    }
  }

  clear(): void {
    this.handlers = {};
  }
}
