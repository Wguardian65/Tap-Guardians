// Read-only App Store Connect status: builds, App Store versions, review submissions, in-app purchases.
// Sends only GET requests. The repository's logs are public, so it prints statuses only: never the key, the token,
// people, prices, or raw API responses.
import { sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const BUNDLE_ID = 'com.evravynstudios.tapguardians';
const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_API_KEY } = process.env;
if (!ASC_KEY_ID || !ASC_ISSUER_ID || !ASC_API_KEY) {
  console.error('Missing ASC_KEY_ID, ASC_ISSUER_ID or ASC_API_KEY (docs/APP_STORE.md, step 4).');
  process.exit(1);
}

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const unsigned = `${b64({ alg: 'ES256', kid: ASC_KEY_ID.trim(), typ: 'JWT' })}.${b64({
  iss: ASC_ISSUER_ID.trim(),
  iat: now,
  exp: now + 600,
  aud: 'appstoreconnect-v1',
})}`;
const signature = sign('sha256', Buffer.from(unsigned), { key: ASC_API_KEY, dsaEncoding: 'ieee-p1363' });
const token = `${unsigned}.${signature.toString('base64url')}`;

async function get(path) {
  const res = await fetch(`https://api.appstoreconnect.apple.com${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${(body.errors ?? []).map((e) => e.code).join(', ')}`);
  }
  return body;
}

let failed = false;
async function section(title, run) {
  console.log(`\n== ${title}`);
  try {
    await run();
  } catch (err) {
    failed = true;
    console.log(`Could not read this: ${err.message}`);
  }
}

const apps = await get(`/v1/apps?filter[bundleId]=${BUNDLE_ID}&fields[apps]=bundleId`);
const app = apps.data.find((a) => a.attributes.bundleId === BUNDLE_ID);
if (!app) {
  console.error('App not found with this key.');
  process.exit(1);
}

await section('Latest builds', async () => {
  const res = await get(
    `/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=5&include=preReleaseVersion,buildBetaDetail`,
  );
  const included = new Map((res.included ?? []).map((i) => [`${i.type}/${i.id}`, i.attributes]));
  const related = (build, name) => {
    const ref = build.relationships?.[name]?.data;
    return ref ? included.get(`${ref.type}/${ref.id}`) : undefined;
  };
  if (!res.data.length) console.log('none');
  for (const b of res.data) {
    const beta = related(b, 'buildBetaDetail');
    console.log(
      `${related(b, 'preReleaseVersion')?.version ?? '?'} build ${b.attributes.version}: ` +
        `${b.attributes.processingState}, expired ${b.attributes.expired}, ` +
        `TestFlight internal ${beta?.internalBuildState ?? '?'}, external ${beta?.externalBuildState ?? '?'}`,
    );
  }
});

await section('App Store versions', async () => {
  const res = await get(`/v1/apps/${app.id}/appStoreVersions?limit=10&include=build`);
  const builds = new Map((res.included ?? []).filter((i) => i.type === 'builds').map((i) => [i.id, i.attributes.version]));
  if (!res.data.length) console.log('none');
  for (const v of res.data) {
    const build = v.relationships?.build?.data;
    console.log(
      `${v.attributes.versionString} (${v.attributes.platform}): ${v.attributes.appVersionState ?? v.attributes.appStoreState}, ` +
        `build ${build ? (builds.get(build.id) ?? '?') : 'not chosen'}, release ${v.attributes.releaseType ?? '?'}`,
    );
  }
});

await section('Review submissions', async () => {
  const res = await get(`/v1/reviewSubmissions?filter[app]=${app.id}&limit=10`);
  if (!res.data.length) console.log('none');
  for (const s of res.data) console.log(`${s.attributes.state}, submitted ${s.attributes.submittedDate ?? 'no'}`);
});

await section('In-app purchases', async () => {
  const source = readFileSync(new URL('../src/content/storeProducts.ts', import.meta.url), 'utf8');
  const expected = [...source.matchAll(/^\s*(?:\{ )?id: '([a-z0-9_]+)'/gm)].map((m) => m[1]);
  const res = await get(`/v1/apps/${app.id}/inAppPurchasesV2?limit=200`);
  const found = new Map(res.data.map((p) => [p.attributes.productId, p.attributes]));
  for (const id of expected) {
    const p = found.get(id);
    console.log(`${id}: ${p ? `${p.state} (${p.inAppPurchaseType})` : 'NOT CREATED'}`);
  }
  const extra = [...found.keys()].filter((id) => !expected.includes(id)).length;
  console.log(`${expected.length} expected, ${extra} other product(s) in App Store Connect`);
});

process.exit(failed ? 1 : 0);
