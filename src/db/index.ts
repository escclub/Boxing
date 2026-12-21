import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

config({ path: ".env.local" });
if (!process.env.DATABASE_URL) {
  config({ path: ".env" });
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("Missing DATABASE_URL");
}

export const pool = new Pool({ connectionString });
export const db = drizzle(pool, { schema });
