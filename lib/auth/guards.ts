import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { AppDb, getDb } from "@/lib/db";
import { leadAssignments } from "@/lib/db/schema";
import { getSessionUser } from "@/lib/auth/session";
import { AuthUser } from "@/types";

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function requireAuth(): Promise<{ db: AppDb; user: AuthUser }> {
  const db = await getDb();
  const user = await getSessionUser(db);
  if (!user) {
    throw new AuthError("Unauthorized. Please log in.", 401);
  }
  return { db, user };
}

export async function requireFounder(): Promise<{ db: AppDb; user: AuthUser }> {
  const { db, user } = await requireAuth();
  if (user.role !== "FOUNDER") {
    throw new AuthError("Forbidden. Founder access required.", 403);
  }
  return { db, user };
}

export async function requireLeadAccess(
  db: AppDb,
  user: AuthUser,
  leadId: string
): Promise<void> {
  if (user.role === "FOUNDER") return;

  const assigned = await db
    .select({ id: leadAssignments.id })
    .from(leadAssignments)
    .where(
      and(
        eq(leadAssignments.leadId, leadId),
        eq(leadAssignments.operatorId, user.id),
        eq(leadAssignments.isActive, true)
      )
    )
    .limit(1);

  if (assigned.length === 0) {
    throw new AuthError(
      "Forbidden. You do not have access to this lead.",
      403
    );
  }
}

export function apiErrorResponse(err: unknown) {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error("[API Error]", err);
  return NextResponse.json(
    { error: "Internal server error" },
    { status: 500 }
  );
}
