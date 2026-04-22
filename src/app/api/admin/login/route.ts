import { NextResponse } from "next/server";
import { z } from "zod";

import { adminSessionCookieName } from "@/lib/adminAuth";
import { signAdminSessionCookie } from "@/lib/adminSession";
import { getClientIp } from "@/lib/request";
import { limitOrThrow } from "@/lib/rateLimit";

const BodySchema = z.object({
  password: z.string().min(1),
});

export async function POST(req: Request) {
  const password = process.env.ADMIN_UI_PASSWORD;
  const secret = process.env.ADMIN_COOKIE_SECRET;

  if (!password || !secret) {
    return NextResponse.json(
      { error: "Server not configured" },
      { status: 500 },
    );
  }

  const ip = getClientIp(req);
  const limited = await limitOrThrow({
    key: ip,
    prefix: "admin_login",
    limit: 10,
    windowSeconds: 60,
  });
  if (!limited.success) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  if (parsed.data.password !== password) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const value = await signAdminSessionCookie({
    secret,
    payload: { iat: Math.floor(Date.now() / 1000) },
  });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(adminSessionCookieName(), value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}

