// Refuses a production build of the live game from anything but the main branch.
//
// Vercel builds every push; only main may become the live game. Git pushes to other branches
// already become previews, but a deploy made with `vercel --prod` from another branch would go
// straight to testers. Vercel's own "deployment policy" needs a paid plan, so this check runs
// first in the Vercel build command (vercel.json) and stops such a build before it goes live.
// Outside Vercel (local builds, CI) it does nothing.
const env = process.env.VERCEL_ENV;
const ref = process.env.VERCEL_GIT_COMMIT_REF;

if (env === 'production' && ref !== 'main') {
  console.error(
    `\nRefusing to publish the live game from ${ref ? `branch "${ref}"` : 'a deploy with no Git branch'}.\n` +
      'Only the main branch goes live. Merge into main (or deploy without --prod for a preview).\n',
  );
  process.exit(1);
}
console.log(env ? `Vercel ${env} build from ${ref ?? 'unknown branch'}: allowed.` : 'Not a Vercel build: no production guard needed.');
