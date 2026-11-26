import { describe, expect, it, vi } from 'vitest';
import { Emitter } from '../../src/core/events';

describe('Emitter', () => {
  it('keeps calling the remaining listeners when one throws', () => {
    const e = new Emitter<{ ping: number }>();
    const seen: number[] = [];
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    e.on('ping', () => {
      throw new Error('boom');
    });
    e.on('ping', (n) => seen.push(n));
    expect(() => e.emit('ping', 7)).not.toThrow();
    expect(seen).toEqual([7]);
    quiet.mockRestore();
  });
});
