// Runs the migrations that have not run yet, in name order (001_, 002_, ...).
// The names of the ones already run are kept in the schema_migrations table.
//
//   npm run db:migrate   apply pending migrations to the current database
//   npm run db:reset     delete the database file, run every migration, then seed.sql
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';

const reset = process.argv.includes('--reset');
const migrationsDir = new URL('../../migrations/', import.meta.url);
const seedFile = new URL('../../seed.sql', import.meta.url);

// --reset: remove the file BEFORE the connection opens it (and the WAL/journal files SQLite may leave).
if (reset) {
  const file = process.env.DATABASE_FILE;
  if (!file) throw new Error('DATABASE_FILE is not set.');
  for (const path of [file, `${file}-journal`, `${file}-wal`, `${file}-shm`]) {
    if (existsSync(path)) rmSync(path);
  }
  console.log(`Deleted ${file}`);
}

// Imported here, after the delete, so the connection creates a new empty file.
const { default: db } = await import('./connection.js');

db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY)');

const done = new Set(db.prepare('SELECT name FROM schema_migrations').pluck().all());
const files = readdirSync(migrationsDir).filter(name => name.endsWith('.sql')).sort();
const markDone = db.prepare('INSERT INTO schema_migrations (name) VALUES (?)');

let ran = 0;
for (const name of files) {
  if (done.has(name)) continue;
  const sql = readFileSync(new URL(name, migrationsDir), 'utf8');
  // One transaction per migration: if any statement fails, none of it is kept.
  db.transaction(() => {
    db.exec(sql);
    markDone.run(name);
  })();
  console.log(`Applied ${name}`);
  ran++;
}
if (ran === 0) console.log('No pending migrations.');

if (reset) {
  db.transaction(() => db.exec(readFileSync(seedFile, 'utf8')))();
  console.log('Seeded demo data from seed.sql');
}

db.close();
