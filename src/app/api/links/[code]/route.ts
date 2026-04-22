import { NextResponse } from "next/server";
import { z } from "zod";

import { getLink, putLink } from "@/lib/kv";
import { isAdminFromRequest } from "@/lib/adminAuth";

async function requireAdmin(req: Request) {
  const admin = await isAdminFromRequest(req);
  if (!admin.ok) return { ok: false as const, status: 401, error: "Unauthorized" };
  return { ok: true as const };
}

export async function GET(
  req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const admin = await requireAdmin(req);
  if (!admin.ok) return NextResponse.json({ error: admin.error }, { status: admin.status });

  const { code } = await ctx.params;
  const link = await getLink(code);
  if (!link) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ link });
}

const PatchSchema = z.object({
  disabled: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const admin = await requireAdmin(req);
  if (!admin.ok) return NextResponse.json({ error: admin.error }, { status: admin.status });

  const { code } = await ctx.params;
  const existing = await getLink(code);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = PatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const disabled = parsed.data.disabled ?? true;
  const next = {
    ...existing,
    disabledAt: disabled ? new Date().toISOString() : undefined,
  };

  await putLink(next);
  return NextResponse.json({ link: next });
}

