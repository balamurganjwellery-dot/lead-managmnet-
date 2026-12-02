import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { invalidateCurrentSession } from "@/lib/auth/session";

export async function POST() {
  try {
    const db = await getDb();
    await invalidateCurrentSession(db);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[POST /api/auth/logout]", err);
    return NextResponse.json({ ok: true });
  }
}
