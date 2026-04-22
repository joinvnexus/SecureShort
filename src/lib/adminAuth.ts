import { cookies } from "next/headers";

import { verifyAdminSessionCookie } from "./adminSession";

const COOKIE_NAME = "admin_session";

export async function isAdminFromRequest(req: Request) {
  const token = process.env.ADMIN_TOKEN;
  const sessionSecret = process.env.ADMIN_COOKIE_SECRET;

  const auth = req.headers.get("authorization") ?? "";
  if (token && auth === `Bearer ${token}`) {
    return { ok: true as const, method: "bearer" as const };
  }

  if (sessionSecret) {
    const cookie = req.headers.get("cookie") ?? "";
    const match = cookie
      .split(";")
      .map((p) => p.trim())
      .find((p) => p.startsWith(`${COOKIE_NAME}=`));
    const value = match?.split("=").slice(1).join("=");
    if (value) {
      const verified = await verifyAdminSessionCookie({
        secret: sessionSecret,
        value,
        maxAgeSeconds: 60 * 60 * 12,
      });
      if (verified.ok) return { ok: true as const, method: "cookie" as const };
    }
  }

  return { ok: false as const };
}

export async function isAdminFromServerCookies() {
  const sessionSecret = process.env.ADMIN_COOKIE_SECRET;
  if (!sessionSecret) return { ok: false as const };
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return { ok: false as const };
  return verifyAdminSessionCookie({
    secret: sessionSecret,
    value,
    maxAgeSeconds: 60 * 60 * 12,
  });
}

export function adminSessionCookieName() {
  return COOKIE_NAME;
}

