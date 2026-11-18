const SUFFIXES = [
  '', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc',
];

/** Format large numbers for UI without overflowing display. */
export function formatNumber(value, digits = 2) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  const abs = Math.abs(n);
  if (abs < 1000) return String(Math.floor(n));

  let tier = Math.floor(Math.log10(abs) / 3);
  if (tier >= SUFFIXES.length) {
    return n.toExponential(digits).replace('+', '');
  }

  const scaled = n / Math.pow(1000, tier);
  const fixed = scaled.toFixed(scaled >= 100 ? 0 : scaled >= 10 ? 1 : digits);
  return `${trimZeros(fixed)}${SUFFIXES[tier]}`;
}

function trimZeros(s) {
  return s.replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
}
