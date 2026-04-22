import { NextResponse } from "next/server";

import { getLink, getRedis } from "@/lib/kv";
import { clicksDayKey, clicksKey } from "@/lib/keys";
import { getClientIp } from "@/lib/request";
import { limitOrThrow } from "@/lib/rateLimit";

export const runtime = "edge";

function yyyymmddNow() {
  const d = new Date();
  const yyyy = String(d.getUTCFullYear());
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${yyyy}${mm}${dd}`;
}

export async function GET(
  req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  const link = await getLink(code);

  if (!link) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (link.disabledAt) {
    return NextResponse.json({ error: "Gone" }, { status: 410 });
  }

  if (link.expiresAt && Date.now() >= Date.parse(link.expiresAt)) {
    return NextResponse.json({ error: "Gone" }, { status: 410 });
  }

  // Optional per-link per-IP throttling; fail open to preserve availability.
  try {
    const ip = getClientIp(req);
    const limit = Number(process.env.REDIRECT_LIMIT_PER_MINUTE_PER_IP ?? "120");
    const limited = await limitOrThrow({
      key: `${code}:${ip}`,
      prefix: "redirect",
      limit: Number.isFinite(limit) && limit > 0 ? limit : 120,
      windowSeconds: 60,
    });
    if (!limited.success) {
      return NextResponse.json({ error: "Rate limited" }, { status: 429 });
    }
  } catch {
    // ignore
  }

  const res = NextResponse.redirect(link.url, { status: 308 });
  res.headers.set("Cache-Control", "no-store");

  // Best-effort counters; never block redirect if Redis is having issues.
  try {
    const redis = getRedis();
    const day = yyyymmddNow();
    await redis
      .multi()
      .incr(clicksKey(code))
      .incr(clicksDayKey(code, day))
      .exec();
  } catch {
    // ignore
  }

  return res;
}

