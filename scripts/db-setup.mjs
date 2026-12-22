import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import nextEnv from "@next/env";
import pg from "pg";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  console.error("Database setup failed: DATABASE_URL is not configured.");
  process.exit(1);
}

const schemaPath = fileURLToPath(new URL("../db/schema.sql", import.meta.url));
const pool = new pg.Pool({ connectionString, max: 1, connectionTimeoutMillis: 8_000, application_name: "gaming-studio-db-setup" });
try {
  const schema = await readFile(path.resolve(schemaPath), "utf8");
  await pool.query(schema);
  console.log("Database schema is ready.");
} catch {
  console.error("Database setup failed. Check DATABASE_URL and database permissions.");
  process.exitCode = 1;
} finally {
  await pool.end();
}
