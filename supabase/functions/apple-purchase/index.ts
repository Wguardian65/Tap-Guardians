// Supabase Edge Function `apple-purchase` (Deno). Checks an In-App Purchase the iPhone app made with StoreKit 2 and
// records it for the signed-in player. Deploy steps: docs/APP_STORE.md, "In-app purchases".
//
// The app sends Apple's signed transaction (JWS). This function:
//   1. checks the signature chain: leaf and intermediate certificates signed by Apple Root CA - G3, whose SHA-256
//      fingerprint is pinned below (from Apple's published root list), with Apple's App Store receipt markers;
//   2. checks the JWS signature with the leaf certificate's key;
//   3. checks the purchase is for this app, a known product, not refunded, and made for this player's account
//      (StoreKit's appAccountToken is the player's account id, so nobody can claim another player's purchase);
//   4. inserts it into public.purchases (supabase/migrations/0011_purchases.sql). The game then collects it with
//      pending_purchases().
//
// No secrets are needed: Apple's root certificate is public, and SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are
// provided to every Edge Function by Supabase. Keep the verification part in sync with apple-notifications.

import * as x509 from 'npm:@peculiar/x509@1.12.3';
import { createClient } from 'npm:@supabase/supabase-js@2';

x509.cryptoProvider.set(crypto);

const BUNDLE_ID = 'com.evravynstudios.tapguardians';
const PRODUCTS = new Set(['sigils_50', 'sigils_140', 'sigils_220', 'sigils_450', 'sigils_950', 'starter_pack', 'supporter_pack']);

// ------------------------------------------------------------------ Apple JWS verification (same in both functions)

/** SHA-256 of Apple Root CA - G3 (Apple's root certificate list). */
const APPLE_ROOT_G3_SHA256 = '63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179';
/** Apple's markers: leaf = App Store receipt signing, intermediate = Apple Worldwide Developer Relations. */
const LEAF_OID = '1.2.840.113635.100.6.11.1';
const INTERMEDIATE_OID = '1.2.840.113635.100.6.2.1';

function b64urlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=');
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

function hex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Verifies a JWS signed by the App Store and returns its payload. Throws on anything wrong. */
async function verifyAppleJws(jws: string): Promise<Record<string, unknown>> {
  const parts = jws.split('.');
  if (parts.length !== 3) throw new Error('not a JWS');
  const header = JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[0]!))) as { alg?: string; x5c?: string[] };
  if (header.alg !== 'ES256' || !Array.isArray(header.x5c) || header.x5c.length !== 3) throw new Error('bad header');
  const [leaf, intermediate, root] = header.x5c.map((c) => new x509.X509Certificate(c));
  if (!leaf || !intermediate || !root) throw new Error('bad chain');
  if (hex(await crypto.subtle.digest('SHA-256', root.rawData)) !== APPLE_ROOT_G3_SHA256) throw new Error('unknown root');
  const now = new Date();
  for (const c of [leaf, intermediate, root]) if (c.notBefore > now || c.notAfter < now) throw new Error('certificate out of date');
  if (!leaf.getExtension(LEAF_OID) || !intermediate.getExtension(INTERMEDIATE_OID)) throw new Error('not an App Store certificate');
  if (!(await intermediate.verify({ publicKey: root, signatureOnly: true }))) throw new Error('intermediate not signed by Apple');
  if (!(await leaf.verify({ publicKey: intermediate, signatureOnly: true }))) throw new Error('leaf not signed by Apple');
  const key = await leaf.publicKey.export({ name: 'ECDSA', namedCurve: 'P-256' }, ['verify']);
  const ok = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    key,
    b64urlToBytes(parts[2]!),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`),
  );
  if (!ok) throw new Error('bad signature');
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(parts[1]!))) as Record<string, unknown>;
}

// ------------------------------------------------------------------ the endpoint

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { error: 'POST only' });

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: auth } = await supabase.auth.getUser(jwt);
  const user = auth?.user;
  if (!user) return reply(401, { error: 'SIGN_IN' });

  let jws = '';
  try {
    jws = String(((await req.json()) as { jws?: unknown }).jws ?? '');
  } catch {
    return reply(400, { error: 'BAD_REQUEST' });
  }
  if (jws.length < 100 || jws.length > 20000) return reply(400, { error: 'BAD_REQUEST' });

  let t: Record<string, unknown>;
  try {
    t = await verifyAppleJws(jws);
  } catch (e) {
    console.warn('apple-purchase: verification failed', String(e));
    return reply(400, { error: 'NOT_VERIFIED' });
  }

  const transactionId = String(t.transactionId ?? '');
  const productId = String(t.productId ?? '');
  const token = String(t.appAccountToken ?? '').toLowerCase();
  const environment = String(t.environment ?? '');
  if (t.bundleId !== BUNDLE_ID) return reply(400, { error: 'WRONG_APP' });
  if (!PRODUCTS.has(productId)) return reply(400, { error: 'UNKNOWN_PRODUCT' });
  if (!/^[0-9]{1,32}$/.test(transactionId)) return reply(400, { error: 'BAD_TRANSACTION' });
  if (token !== user.id.toLowerCase()) return reply(403, { error: 'OTHER_ACCOUNT' });
  if (t.revocationDate) return reply(409, { error: 'REFUNDED' });

  const { error: insertError } = await supabase.from('purchases').upsert(
    {
      transaction_id: transactionId,
      original_transaction_id: String(t.originalTransactionId ?? transactionId),
      user_id: user.id,
      product_id: productId,
      environment,
      purchased_at: typeof t.purchaseDate === 'number' ? new Date(t.purchaseDate).toISOString() : null,
    },
    { onConflict: 'transaction_id', ignoreDuplicates: true },
  );
  if (insertError) {
    console.error('apple-purchase: insert failed', insertError.message);
    return reply(500, { error: 'SERVER' });
  }
  const { data: row } = await supabase.from('purchases').select('user_id').eq('transaction_id', transactionId).maybeSingle();
  if (!row || row.user_id !== user.id) return reply(403, { error: 'OTHER_ACCOUNT' });
  return reply(200, { ok: true, transactionId, productId, environment });
});
