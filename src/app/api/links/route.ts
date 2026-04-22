import { NextResponse } from "next/server";
import { z } from "zod";

import { getLink, putLink } from "@/lib/kv";
import type { LinkRecord } from "@/lib/types";
import { randomCode } from "@/lib/code";
import { isAdminFromRequest } from "@/lib/adminAuth";
import { getClientIp } from "@/lib/request";
import { limitOrThrow } from "@/lib/rateLimit";
import { verifyTurnstile } from "@/lib/turnstile";
import { validateDestinationUrl } from "@/lib/validateUrl";

async function requireAdmin(req: Request) {
  const admin = await isAdminFromRequest(req);
  if (!admin.ok) return { ok: false as const, status: 401, error: "Unauthorized" };
  return { ok: true as const };
}

const CreateSchema = z.object({
  url: z.string(),
  code: z.string().min(3).max(32).optional(),
  expiresAt: z.string().datetime().optional(),
  maxClicks: z.number().int().positive().optional(),
  turnstileToken: z.string().min(1).optional(),
});

export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = CreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const ip = getClientIp(req);
  const createLimit = Number(process.env.CREATE_LIMIT_PER_MINUTE ?? "20");
  const createWindowSeconds = 60;
  const limited = await limitOrThrow({
    key: ip,
    prefix: "create",
    limit: Number.isFinite(createLimit) && createLimit > 0 ? createLimit : 20,
    windowSeconds: createWindowSeconds,
  });
  if (!limited.success) {
    const retryAfter = Math.max(
      1,
      Math.ceil((limited.reset - Date.now()) / 1000),
    );
    return NextResponse.json(
      { error: "Rate limited" },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret) {
    const token = parsed.data.turnstileToken;
    if (!token) {
      return NextResponse.json({ error: "Turnstile required" }, { status: 400 });
    }
    const t = await verifyTurnstile({
      secretKey: turnstileSecret,
      token,
      remoteip: ip,
    });
    if (!t.ok) {
      return NextResponse.json({ error: t.error }, { status: 400 });
    }
  }

  const v = validateDestinationUrl(parsed.data.url);
  if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

  const now = new Date().toISOString();
  const requestedCode = parsed.data.code?.trim();

  let code = requestedCode ?? randomCode(8);
  for (let i = 0; i < 5; i++) {
    const existing = await getLink(code);
    if (!existing) break;
    if (requestedCode) {
      return NextResponse.json({ error: "Code already exists" }, { status: 409 });
    }
    code = randomCode(8);
  }

  const collision = await getLink(code);
  if (collision) {
    return NextResponse.json({ error: "Could not allocate code" }, { status: 503 });
  }

  const record: LinkRecord = {
    code,
    url: v.url,
    createdAt: now,
    expiresAt: parsed.data.expiresAt,
    maxClicks: parsed.data.maxClicks,
  };

  await putLink(record);

  return NextResponse.json(
    {
      code,
      shortUrl: new URL(`/${code}`, req.url).toString(),
      link: record,
    },
    { status: 201 },
  );
}

