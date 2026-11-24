import Decimal, { type DecimalSource } from 'break_eternity.js';

export { Decimal };
export type { DecimalSource };

export function D(value: DecimalSource): Decimal {
  return new Decimal(value);
}

export const ZERO = new Decimal(0);
export const ONE = new Decimal(1);

export function isValidDecimal(value: Decimal): boolean {
  return !value.isNan() && value.isFinite();
}

/** Parses a serialized decimal. Returns null for anything that is not a finite, non-negative value. */
export function parseDecimal(raw: unknown): Decimal | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  if (typeof raw === 'string' && raw.trim() === '') return null;
  let value: Decimal;
  try {
    value = new Decimal(raw);
  } catch {
    return null;
  }
  if (!isValidDecimal(value) || value.lt(0)) return null;
  return value;
}

export function serializeDecimal(value: Decimal): string {
  return value.toString();
}
