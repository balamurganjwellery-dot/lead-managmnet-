import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle, type AnyD1Database } from "drizzle-orm/d1";
import * as schema from "./schema";

export async function getDb() {
  const { env } = await getCloudflareContext({ async: true });
  const dbBinding = (env as { DB?: AnyD1Database }).DB;
  if (!dbBinding) {
    throw new Error(
      "Cloudflare D1 binding 'DB' is missing. Check wrangler.jsonc."
    );
  }
  return drizzle(dbBinding, { schema });
}

export type AppDb = Awaited<ReturnType<typeof getDb>>;
