import fs from 'node:fs';
import path from 'node:path';

const prismaDir = path.resolve(process.cwd(), 'prisma');
const targetSchema = path.join(prismaDir, 'schema.prisma');
const pgSchema = path.join(prismaDir, 'schema.postgresql.prisma');
const sqliteSchema = path.join(prismaDir, 'schema.sqlite.prisma');

// Load .env manually if present (no external dep required)
const envPath = path.resolve(process.cwd(), '.env');
if (!process.env.DATABASE_URL && fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^\s*DATABASE_URL\s*=\s*"?([^"]+)"?\s*$/);
    if (match) {
      process.env.DATABASE_URL = match[1].trim();
      break;
    }
  }
}

const dbUrl = (process.env.DATABASE_URL || '').trim();
const isPostgres = dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://');

// Ensure we preserve an immutable copy of the SQLite schema
if (!fs.existsSync(sqliteSchema) && fs.existsSync(targetSchema)) {
  const current = fs.readFileSync(targetSchema, 'utf8');
  if (current.includes('provider = "sqlite"')) {
    fs.writeFileSync(sqliteSchema, current);
  }
}

if (isPostgres) {
  if (!fs.existsSync(pgSchema)) {
    console.error('[prepare-prisma] Missing prisma/schema.postgresql.prisma');
    process.exit(1);
  }
  fs.copyFileSync(pgSchema, targetSchema);
  console.log('[prepare-prisma] Configured Prisma schema for PostgreSQL.');
} else if (fs.existsSync(sqliteSchema)) {
  fs.copyFileSync(sqliteSchema, targetSchema);
  console.log('[prepare-prisma] Configured Prisma schema for SQLite.');
} else {
  console.log('[prepare-prisma] Using existing prisma/schema.prisma.');
}
