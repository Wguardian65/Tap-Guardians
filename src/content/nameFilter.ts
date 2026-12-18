/**
 * The public-name filter for leaderboard names and guild names (App Store guideline 1.2: apps that show
 * what players type need a way to filter it). supabase/migrations/0012_moderation.sql holds the same
 * lists and rules in `public.tg_name_blocked`, which the database checks on every save; keep them in step.
 *
 * Names are short (3 to 20 characters of letters, numbers, spaces and . _ - '), so the check is simple:
 * look-alike digits and symbols become letters, then
 *  - STRONG words are refused anywhere in the name, with separators removed, both as typed and with
 *    repeated letters squeezed ("fuuuck"), and
 *  - TOKEN words, which also occur inside ordinary words ("Cassandra", "Peacock"), are refused only as a
 *    whole word.
 */

/** Refused anywhere in the name. Written lowercase, letters only. */
export const STRONG_WORDS: readonly string[] = [
  'fuck', 'shit', 'cunt', 'nigg', 'niga', 'fagg', 'fagot', 'bitch', 'whore', 'slut', 'pussy', 'pusy', 'penis',
  'vagina', 'porn', 'hitler', 'retard', 'molest', 'pedophil', 'twat', 'jizz', 'jiz', 'dildo', 'motherf', 'nazis',
];

/** Refused only as a whole word. */
export const TOKEN_WORDS: readonly string[] = [
  'ass', 'arse', 'asshole', 'fag', 'fags', 'cum', 'sex', 'sexy', 'anal', 'anus', 'dick', 'dicks', 'cock', 'cocks',
  'kike', 'spic', 'chink', 'coon', 'pedo', 'rape', 'raped', 'nazi', 'kkk', 'tits', 'titty', 'boob', 'boobs', 'hoe',
  'hoes', 'nude', 'nudes', 'niger', 'fuk', 'fuq', 'wank', 'wanker', 'rapist', 'bastard', 'piss',
];

const LOOKALIKE: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', $: 's', '!': 'i' };

/** Lowercase with look-alike digits and symbols turned into letters. */
export function normalizeName(raw: string): string {
  let out = '';
  for (const ch of raw.toLowerCase()) out += LOOKALIKE[ch] ?? ch;
  return out;
}

/** Repeated letters squeezed to one: "fuuuck" to "fuck". */
const squeeze = (s: string): string => s.replace(/(.)\1+/g, '$1');

/** True when a public name passes the filter. Only judges the words; the shape rules live elsewhere. */
export function nameAllowed(raw: string): boolean {
  const norm = normalizeName(raw);
  const compact = norm.replace(/[^a-z]/g, '');
  const squeezed = squeeze(compact);
  for (const w of STRONG_WORDS) {
    if (compact.includes(w) || squeezed.includes(w)) return false;
  }
  const tokens = norm.split(/[^a-z]+/).filter(Boolean);
  for (const t of tokens) {
    if (TOKEN_WORDS.includes(t) || TOKEN_WORDS.includes(squeeze(t))) return false;
  }
  return true;
}

/** The message players see when a name is refused. */
export const NAME_REFUSED = 'That name is not allowed. Please pick another.';
