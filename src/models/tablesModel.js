// Tables model (restaurant tables M1..M13): the only code that runs SQL on the tables table.
// API { id, code, seats, joinable: true, active: true } <-> joinable, active as 0/1.

const SELECT = 'SELECT id, code, seats, joinable, active FROM tables';

const SET = {
  code: 'code = ?',
  seats: 'seats = ?',
  joinable: 'joinable = ?',
  active: 'active = ?',
};

const toDb = value => (typeof value === 'boolean' ? (value ? 1 : 0) : value);

function toApi(row) {
  if (!row) return null;
  return { ...row, joinable: row.joinable === 1, active: row.active === 1 };
}

export function createTablesModel(db) {
  const all = db.prepare(`${SELECT} ORDER BY id`);
  const byId = db.prepare(`${SELECT} WHERE id = ?`);
  const insert = db.prepare('INSERT INTO tables (code, seats, joinable, active) VALUES (?, ?, ?, ?)');
  const del = db.prepare('DELETE FROM tables WHERE id = ?');

  function findAll() {
    return all.all().map(toApi);
  }

  function findById(id) {
    return toApi(byId.get(id));
  }

  // A repeated code throws an error with code 'SQLITE_CONSTRAINT_UNIQUE'.
  function create(fields) {
    const info = insert.run(fields.code, fields.seats, toDb(fields.joinable), toDb(fields.active));
    return findById(info.lastInsertRowid);
  }

  function update(id, fields) {
    const keys = Object.keys(fields).filter(key => key in SET && fields[key] !== undefined);
    if (keys.length === 0) return findById(id);
    const sql = `UPDATE tables SET ${keys.map(key => SET[key]).join(', ')} WHERE id = ?`;
    const info = db.prepare(sql).run(...keys.map(key => toDb(fields[key])), id);
    return info.changes === 0 ? null : findById(id);
  }

  // Bookings on this table keep existing with table_id = NULL (ON DELETE SET NULL).
  function remove(id) {
    return del.run(id).changes > 0;
  }

  return { findAll, findById, create, update, remove };
}
