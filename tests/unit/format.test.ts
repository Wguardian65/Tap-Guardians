import { describe, expect, it } from 'vitest';
import { Decimal } from '../../src/core/bignum';
import { formatDuration, formatNumber, suffixForGroup } from '../../src/core/format';

describe('formatNumber (letters)', () => {
  it.each([
    [0, '0'],
    [7, '7'],
    [999, '999'],
    [1000, '1K'],
    [1500, '1.5K'],
    [12_340, '12.3K'],
    [999_999, '999K'],
    [1_000_000, '1M'],
    [2.5e9, '2.5B'],
    [7.77e12, '7.77T'],
    [1e15, '1aa'],
    [3.21e18, '3.21ab'],
    [1e21, '1ac'],
  ])('%s -> %s', (value, expected) => {
    expect(formatNumber(value)).toBe(expected);
  });

  it('never rounds up into the next suffix', () => {
    expect(formatNumber(999_999.9)).toBe('999K');
    expect(formatNumber(new Decimal('9.999e14'))).toBe('999T');
  });

  it('handles values far beyond float64', () => {
    expect(formatNumber(new Decimal('1e400'))).toMatch(/^[\d.]+[a-z]{2}$/);
    const huge = new Decimal('1e5000');
    expect(formatNumber(huge)).toBe('1.00e5000');
    expect(formatNumber(new Decimal('ee20'))).toMatch(/^e/);
  });

  it('maps thousands-groups to suffixes', () => {
    expect(suffixForGroup(0)).toBe('');
    expect(suffixForGroup(4)).toBe('T');
    expect(suffixForGroup(5)).toBe('aa');
    expect(suffixForGroup(6)).toBe('ab');
    expect(suffixForGroup(5 + 26)).toBe('ba');
    expect(suffixForGroup(4 + 26 * 26)).toBe('zz');
    expect(suffixForGroup(5 + 26 * 26)).toBeNull();
  });

  it('formats small fractional values only when decimals are requested', () => {
    expect(formatNumber(2.75)).toBe('2');
    expect(formatNumber(2.75, { decimals: 1 })).toBe('2.7');
  });

  it('formats negatives', () => {
    expect(formatNumber(-1500)).toBe('-1.5K');
  });
});

describe('formatNumber (scientific)', () => {
  it('uses mantissa/exponent above 1000', () => {
    expect(formatNumber(999, { notation: 'scientific' })).toBe('999');
    expect(formatNumber(1234, { notation: 'scientific' })).toBe('1.23e3');
    expect(formatNumber(new Decimal('4.56e78'), { notation: 'scientific' })).toBe('4.56e78');
  });
});

describe('formatDuration', () => {
  it('formats seconds, minutes and hours', () => {
    expect(formatDuration(9)).toBe('9s');
    expect(formatDuration(75)).toBe('1m 15s');
    expect(formatDuration(3 * 3600 + 120)).toBe('3h 2m');
    expect(formatDuration(7 * 24 * 3600)).toBe('7d');
    expect(formatDuration(3 * 24 * 3600 + 5 * 3600)).toBe('3d 5h');
  });
});
