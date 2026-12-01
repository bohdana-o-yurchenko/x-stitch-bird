import { neon } from "@neondatabase/serverless";

/** Lakebase Postgres over HTTP — one query per request suits serverless route handlers. Pooled connection. */
export const sql = neon(process.env.DATABASE_URL!);

/** Queries made with `sql` (not awaited yet), run together: all of them or none. */
export const transaction = (queries: ReturnType<typeof sql>[]) => sql.transaction(queries);
