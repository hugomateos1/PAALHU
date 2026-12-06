// Recognises the SQLite errors a controller can turn into a 409 Conflict.
// better-sqlite3 throws a SqliteError whose `code` says which constraint failed.

// UNIQUE: e.g. a second table called M7, or a customer email that is already taken.
export function isUniqueError(err) {
  return err?.code === 'SQLITE_CONSTRAINT_UNIQUE';
}

// A row that other rows still point to with ON DELETE RESTRICT, e.g. a dish inside an order.
// SQLite reports RESTRICT as SQLITE_CONSTRAINT_TRIGGER and a missing parent as SQLITE_CONSTRAINT_FOREIGNKEY.
export function isForeignKeyError(err) {
  return err?.code === 'SQLITE_CONSTRAINT_TRIGGER' || err?.code === 'SQLITE_CONSTRAINT_FOREIGNKEY';
}

// The body of a 409, in the same shape as a 400 ({ errors: [{ field, message }] }),
// so the pages show the message under its field like any other error.
export function conflict(field, message) {
  return { errors: [{ field, message }] };
}
