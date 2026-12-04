// Opens the SQLite database once, when this module is first imported.
// Every model receives this same connection (see src/models/index.js).
// The file name comes from .env (DATABASE_FILE), never from the code.
import Database from 'better-sqlite3';

const file = process.env.DATABASE_FILE;
if (!file) {
  throw new Error('DATABASE_FILE is not set. Copy .env.example to .env and run with node --env-file=.env');
}

const db = new Database(file);

// SQLite ignores REFERENCES / ON DELETE unless this is turned on, on every connection.
db.pragma('foreign_keys = ON');

export default db;
