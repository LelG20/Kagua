import { config } from 'dotenv';
import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

config({ path: '.env.local', quiet: true });
const sql = neon(process.env.DATABASE_URL!);
for (const stmt of readFileSync('db/schema.sql', 'utf8').split(';').map((s) => s.trim()).filter(Boolean)) {
  await sql.query(stmt);
}
console.log('migrated');
