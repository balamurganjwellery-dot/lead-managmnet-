import { drizzle } from "drizzle-orm/netlify-db";
import * as schema from "./schema";

function createDb() {
  return drizzle({ schema });
}

type DbInstance = ReturnType<typeof createDb>;
let cachedDb: DbInstance | null = null;

export async function getDb(): Promise<DbInstance> {
  if (!cachedDb) {
    cachedDb = createDb();
  }
  return cachedDb;
}

export type AppDb = DbInstance;
