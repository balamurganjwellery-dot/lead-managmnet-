import { NextRequest, NextResponse } from "next/server";
import { count } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { hashPassword } from "@/lib/auth/password";

export async function POST(req: NextRequest) {
  const secret = process.env.BOOTSTRAP_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as {
    founders?: { name: string; email: string; phone?: string; password: string }[];
  } | null;

  if (!body?.founders || body.founders.length === 0) {
    return NextResponse.json(
      { error: "Provide founders array" },
      { status: 400 }
    );
  }

  const db = await getDb();
  const [{ total }] = await db.select({ total: count() }).from(users);
  if (total > 0) {
    return NextResponse.json(
      { error: "Users already initialized" },
      { status: 409 }
    );
  }

  const now = new Date().toISOString();
  for (const f of body.founders) {
    await db
      .insert(users)
      .values({
        id: crypto.randomUUID(),
        name: f.name,
        email: f.email.toLowerCase(),
        phone: f.phone ?? null,
        passwordHash: await hashPassword(f.password),
        role: "FOUNDER",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();
  }

  return NextResponse.json({ ok: true, count: body.founders.length });
}
