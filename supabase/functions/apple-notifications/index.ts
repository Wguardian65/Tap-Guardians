// Supabase Edge Function `apple-notifications` (Deno). Receives App Store Server Notifications (version 2) and marks
// refunded or revoked In-App Purchases, so the game takes them back (pending_purchases() lists them as `revoke`).
// Apple calls this URL directly, so it is deployed with "Verify JWT" OFF; every message is instead checked as signed
// by Apple, exactly like apple-purchase. Deploy steps: docs/APP_STORE.md, "In-app purchases".
//
// Keep the verification part in sync with apple-purchase.

import * as x509 from 'npm:@peculiar/x509@1.12.3';
import { createClient } from 'npm:@supabase/supabase-js@2';

x509.cryptoProvider.set(crypto);

const BUNDLE_ID = 'com.evravynstudios.tapguardians';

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

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('POST only', { status: 405 });
  let signedPayload = '';
  try {
    signedPayload = String(((await req.json()) as { signedPayload?: unknown }).signedPayload ?? '');
  } catch {
    return new Response('bad request', { status: 400 });
  }
  let note: Record<string, unknown>;
  try {
    note = await verifyAppleJws(signedPayload);
  } catch (e) {
    console.warn('apple-notifications: verification failed', String(e));
    return new Response('not verified', { status: 400 });
  }
  const type = String(note.notificationType ?? '');
  const data = (note.data ?? {}) as Record<string, unknown>;
  if (data.bundleId !== BUNDLE_ID) return new Response('wrong app', { status: 400 });
  // Only refunds and revocations change anything; everything else (tests, consumption requests...) is acknowledged.
  if (type !== 'REFUND' && type !== 'REVOKE') return new Response('ok', { status: 200 });
  if (typeof data.signedTransactionInfo !== 'string') return new Response('ok', { status: 200 });
  let t: Record<string, unknown>;
  try {
    t = await verifyAppleJws(data.signedTransactionInfo);
  } catch (e) {
    console.warn('apple-notifications: transaction not verified', String(e));
    return new Response('not verified', { status: 400 });
  }
  const transactionId = String(t.transactionId ?? '');
  if (!/^[0-9]{1,32}$/.test(transactionId)) return new Response('ok', { status: 200 });
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const { error } = await supabase
    .from('purchases')
    .update({ revoked_at: new Date().toISOString() })
    .eq('transaction_id', transactionId)
    .is('revoked_at', null);
  if (error) {
    console.error('apple-notifications: update failed', error.message);
    return new Response('retry', { status: 500 });
  }
  return new Response('ok', { status: 200 });
});
