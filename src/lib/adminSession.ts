import { base64UrlDecodeToBytes, base64UrlEncode } from "./base64url";

type SessionPayload = {
  iat: number;
};

function timingSafeEqual(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) out |= a[i] ^ b[i];
  return out === 0;
}

async function hmacSha256(secret: string, msg: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(msg));
  return new Uint8Array(sig);
}

export async function signAdminSessionCookie(opts: {
  secret: string;
  payload: SessionPayload;
}) {
  const payloadJson = JSON.stringify(opts.payload);
  const payloadB64 = base64UrlEncode(new TextEncoder().encode(payloadJson));
  const sig = await hmacSha256(opts.secret, payloadB64);
  const sigB64 = base64UrlEncode(sig);
  return `${payloadB64}.${sigB64}`;
}

export async function verifyAdminSessionCookie(opts: {
  secret: string;
  value: string;
  maxAgeSeconds: number;
}) {
  const parts = opts.value.split(".");
  if (parts.length !== 2) return { ok: false as const };
  const [payloadB64, sigB64] = parts;

  const expected = await hmacSha256(opts.secret, payloadB64);
  const provided = base64UrlDecodeToBytes(sigB64);
  if (!timingSafeEqual(expected, provided)) return { ok: false as const };

  const payloadBytes = base64UrlDecodeToBytes(payloadB64);
  let payload: SessionPayload;
  try {
    payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as SessionPayload;
  } catch {
    return { ok: false as const };
  }
  if (typeof payload.iat !== "number") return { ok: false as const };

  const ageSeconds = Math.floor(Date.now() / 1000) - payload.iat;
  if (ageSeconds < 0 || ageSeconds > opts.maxAgeSeconds) return { ok: false as const };

  return { ok: true as const, payload };
}

