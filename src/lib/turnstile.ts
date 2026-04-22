import { z } from "zod";

const VerifyResponseSchema = z.object({
  success: z.boolean(),
  "error-codes": z.array(z.string()).optional(),
});

export async function verifyTurnstile(opts: {
  secretKey: string;
  token: string;
  remoteip?: string;
}) {
  const form = new FormData();
  form.set("secret", opts.secretKey);
  form.set("response", opts.token);
  if (opts.remoteip) form.set("remoteip", opts.remoteip);

  const resp = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    { method: "POST", body: form },
  );

  const json = await resp.json().catch(() => null);
  const parsed = VerifyResponseSchema.safeParse(json);
  if (!parsed.success) return { ok: false as const, error: "Turnstile error" };
  if (!parsed.data.success) {
    return {
      ok: false as const,
      error: "Turnstile verification failed",
      codes: parsed.data["error-codes"] ?? [],
    };
  }

  return { ok: true as const };
}

