/**
 * Storage boundary for saves. Phase 1 ships a localStorage adapter; a future Supabase-backed
 * remote save will sit beside this (async, authenticated) rather than replace local checkpoints.
 */
export interface StorageAdapter {
  read(key: string): string | null;
  write(key: string, value: string): void;
  remove(key: string): void;
  keys(): string[];
}

export class LocalStorageAdapter implements StorageAdapter {
  private readonly storage: Storage;

  constructor(storage: Storage = window.localStorage) {
    this.storage = storage;
  }

  read(key: string): string | null {
    try {
      return this.storage.getItem(key);
    } catch {
      return null;
    }
  }

  write(key: string, value: string): void {
    this.storage.setItem(key, value);
  }

  remove(key: string): void {
    try {
      this.storage.removeItem(key);
    } catch {
      /* ignore */
    }
  }

  keys(): string[] {
    const out: string[] = [];
    try {
      for (let i = 0; i < this.storage.length; i++) {
        const k = this.storage.key(i);
        if (k !== null) out.push(k);
      }
    } catch {
      /* ignore */
    }
    return out;
  }
}

export class MemoryStorageAdapter implements StorageAdapter {
  readonly data = new Map<string, string>();

  read(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }

  write(key: string, value: string): void {
    this.data.set(key, value);
  }

  remove(key: string): void {
    this.data.delete(key);
  }

  keys(): string[] {
    return [...this.data.keys()];
  }
}

/** Probes whether localStorage is usable (it can throw in private modes or sandboxed iframes). */
export function createDefaultStorage(): StorageAdapter {
  try {
    const probe = '__tg_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return new LocalStorageAdapter();
  } catch {
    return new MemoryStorageAdapter();
  }
}
