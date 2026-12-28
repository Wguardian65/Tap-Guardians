import { Decimal, type DecimalSource } from './bignum';

export type Notation = 'letters' | 'scientific';

const BASE_SUFFIXES = ['', 'K', 'M', 'B', 'T'];
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
/** Highest thousands-group that has a letter suffix ("zz"). Beyond this we fall back to scientific. */
const MAX_LETTER_GROUP = BASE_SUFFIXES.length - 1 + ALPHABET.length * ALPHABET.length;

export function suffixForGroup(group: number): string | null {
  if (group < 0) return null;
  if (group < BASE_SUFFIXES.length) return BASE_SUFFIXES[group];
  const n = group - BASE_SUFFIXES.length;
  if (n >= ALPHABET.length * ALPHABET.length) return null;
  return ALPHABET[Math.floor(n / ALPHABET.length)] + ALPHABET[n % ALPHABET.length];
}

/** Truncates (never rounds up) so 999.99K is shown as 999K rather than 1000K. */
function mantissaString(mantissa: number): string {
  const digits = mantissa >= 100 ? 0 : mantissa >= 10 ? 1 : 2;
  const factor = 10 ** digits;
  const truncated = Math.floor(mantissa * factor + 1e-9) / factor;
  let s = truncated.toFixed(digits);
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s;
}

function formatSmall(n: number, decimals: number): string {
  if (decimals > 0 && n < 100 && n % 1 !== 0) {
    const factor = 10 ** decimals;
    return (Math.floor(n * factor + 1e-9) / factor).toString();
  }
  // A small amount is not nothing: a first companion's hit reads 0.4, never 0.
  if (n >= 0.05 && n < 1 - 1e-9) return (Math.max(1, Math.floor(n * 10 + 1e-9)) / 10).toString();
  return Math.floor(n + 1e-9).toString();
}

function formatScientific(value: Decimal): string {
  const log = value.log10();
  if (log.gte(1e15)) {
    return `e${formatScientific(log)}`;
  }
  const exponent = Math.floor(log.toNumber() + 1e-12);
  let mantissa = value.div(Decimal.pow(10, exponent)).toNumber();
  let exp = exponent;
  if (mantissa >= 10) {
    mantissa /= 10;
    exp += 1;
  }
  const m = Math.floor(mantissa * 100 + 1e-9) / 100;
  return `${m.toFixed(2)}e${exp}`;
}

export interface FormatOptions {
  notation?: Notation;
  /** Decimal places for values below 100 that are not whole numbers. */
  decimals?: number;
}

export function formatNumber(input: DecimalSource, options: FormatOptions = {}): string {
  const notation = options.notation ?? 'letters';
  const decimals = options.decimals ?? 0;
  const value = new Decimal(input);
  if (value.isNan()) return '?';
  if (!value.isFinite()) return value.lt(0) ? '-∞' : '∞';
  if (value.lt(0)) return `-${formatNumber(value.neg(), options)}`;
  if (value.lt(1000)) return formatSmall(value.toNumber(), decimals);

  if (notation === 'scientific') return formatScientific(value);

  const log = value.log10();
  if (log.gte((MAX_LETTER_GROUP + 1) * 3)) return formatScientific(value);
  const exponent = Math.floor(log.toNumber() + 1e-12);
  const group = Math.floor(exponent / 3);
  const suffix = suffixForGroup(group);
  if (suffix === null) return formatScientific(value);
  let mantissa = value.div(Decimal.pow(10, group * 3)).toNumber();
  if (mantissa >= 1000) {
    // Floating point edge: value is a hair below the next group.
    const nextSuffix = suffixForGroup(group + 1);
    if (nextSuffix === null) return formatScientific(value);
    mantissa /= 1000;
    return `${mantissaString(mantissa)}${nextSuffix}`;
  }
  return `${mantissaString(mantissa)}${suffix}`;
}

export function formatPercent(fraction: number, decimals = 1): string {
  const pct = fraction * 100;
  const factor = 10 ** decimals;
  return `${(Math.round(pct * factor) / factor).toString()}%`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h >= 48) return `${Math.floor(h / 24)}d ${h % 24}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A calendar day for players: '2027-01-08' reads 'January 8'. Anything else is returned as it is. */
export function formatDay(iso: string): string {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(iso);
  const month = m ? MONTHS[Number(m[1]) - 1] : undefined;
  return m && month ? `${month} ${Number(m[2])}` : iso;
}
