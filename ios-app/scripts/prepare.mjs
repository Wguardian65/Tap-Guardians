// Copies the built web game (../dist, from `npm run build` in the repo root) into www/ for the app, and adds
// native.js (the phone bridge, src/native.ts) so it runs before the game. Run from ios-app/.
import { build } from 'esbuild';
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const dist = new URL('../../dist/', import.meta.url);
const www = new URL('../www/', import.meta.url);
if (!existsSync(new URL('index.html', dist))) {
  console.error('No ../dist/index.html: run `npm run build` in the repository root first.');
  process.exit(1);
}
rmSync(www, { recursive: true, force: true });
cpSync(dist, www, { recursive: true });
// The service worker and web install files do nothing in the app.
for (const f of ['sw.js', 'offline.html']) rmSync(new URL(f, www), { force: true });

await build({
  entryPoints: [new URL('../src/native.ts', import.meta.url).pathname],
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: true,
  outfile: new URL('native.js', www).pathname,
});

const indexUrl = new URL('index.html', www);
let html = readFileSync(indexUrl, 'utf8');
if (!html.includes('native.js')) {
  // A classic script in <head> runs before the game's deferred module script.
  html = html.replace(/<head>/i, '<head>\n    <script src="./native.js"></script>');
  writeFileSync(indexUrl, html);
}
console.log('www/ ready: web build plus native.js');
