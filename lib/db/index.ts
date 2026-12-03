import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

function createDb() {
  const connectionString =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NETLIFY_DB_URL;

  if (!connectionString) {
    throw new Error(
      "Database connection string is missing. Set DATABASE_URL or POSTGRES_URL."
    );
  }

  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes("localhost")
      ? false
      : { rejectUnauthorized: false },
  });

  return drizzle({ client: pool, schema });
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
