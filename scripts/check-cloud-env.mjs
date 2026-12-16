// Checks the public Supabase values a build will use, the same way src/cloud/supabase.ts does, and says what is
// wrong without printing them. Exit code 1 when the game would turn cloud features (sign-in, cloud saves) off.
const raw = (name) => process.env[name] ?? '';
const problems = [];

const urlRaw = raw('NEXT_PUBLIC_SUPABASE_URL');
const url = urlRaw.trim().replace(/\/+$/, '');
if (!urlRaw) problems.push('NEXT_PUBLIC_SUPABASE_URL is empty.');
else if (!/^https:\/\/[^/]+$/.test(url)) {
  const hints = [];
  if (urlRaw !== urlRaw.trim()) hints.push('it has spaces or line breaks at the start or end');
  if (/["'<>]/.test(urlRaw)) hints.push('it contains quote marks or angle brackets');
  if (!/^https:\/\//.test(url.replace(/^["']/, ''))) hints.push('it does not start with https://');
  if (/^["']?https:\/\/[^/]+\/./.test(url)) hints.push('it has a path after the address (it must end at .supabase.co)');
  if (/supabase\.com\/dashboard/.test(url)) hints.push('it is the dashboard page address, not the Project URL');
  problems.push(`NEXT_PUBLIC_SUPABASE_URL is not a bare https://<project>.supabase.co address${hints.length ? ': ' + hints.join('; ') : ''}. Length ${urlRaw.length}.`);
} else if (!/\.supabase\.co$/.test(url)) {
  console.log('Note: NEXT_PUBLIC_SUPABASE_URL is a valid address but does not end in .supabase.co (fine only for a custom domain).');
}

const keyRaw = raw('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
const key = keyRaw.trim();
if (!key) problems.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is empty.');
else {
  if (/^sb_secret_/.test(key)) problems.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is a SECRET key (sb_secret_...). Replace it with the publishable key and rotate the secret key in Supabase.');
  else if (!/^sb_publishable_/.test(key) && !/^eyJ/.test(key)) problems.push(`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY does not look like a publishable key (should start with sb_publishable_ or eyJ). Length ${keyRaw.length}.`);
  if (keyRaw !== key) console.log('Note: the key has spaces or line breaks at the start or end (the game trims them, so this is fine).');
  if (/["']/.test(key)) problems.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY contains quote marks.');
}

if (problems.length) {
  for (const p of problems) console.log(`::error::${p}`);
  process.exit(1);
}
console.log('Supabase values look right: the game will turn on sign-in and cloud saves.');
