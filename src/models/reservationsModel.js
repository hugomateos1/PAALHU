// Reservations model: the only code that runs SQL on the reservations table.
// API { id, name, phone, date, time, guests, status, notes, tableId, userId }
// <-> table_id, user_id (NULL = no table assigned yet / booked without an account).

const SELECT = `
  SELECT id, name, phone, date, time, guests, status, notes,
         table_id AS tableId, user_id AS userId
  FROM reservations`;

const SET = {
  name: 'name = ?',
  phone: 'phone = ?',
  date: 'date = ?',
  time: 'time = ?',
  guests: 'guests = ?',
  status: 'status = ?',
  notes: 'notes = ?',
  tableId: 'table_id = ?',
  userId: 'user_id = ?',
};

export function createReservationsModel(db) {
  const all = db.prepare(`${SELECT} ORDER BY id`);
  const byId = db.prepare(`${SELECT} WHERE id = ?`);
  const byUser = db.prepare(`${SELECT} WHERE user_id = ? ORDER BY id`);
  const insert = db.prepare(`
    INSERT INTO reservations (name, phone, date, time, guests, status, notes, table_id, user_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const del = db.prepare('DELETE FROM reservations WHERE id = ?');

  function findAll() {
    return all.all();
  }

  function findById(id) {
    return byId.get(id) ?? null;
  }

  // The bookings linked to one account (a customer's own list). Filtered in SQL, like the dish filters.
  function findByUserId(userId) {
    return byUser.all(userId);
  }

  function create(fields) {
    const info = insert.run(
      fields.name, fields.phone, fields.date, fields.time, fields.guests, fields.status,
      fields.notes ?? '', fields.tableId ?? null, fields.userId ?? null,
    );
    return findById(info.lastInsertRowid);
  }

  // Changes only the fields that are given, so it serves both PUT and PATCH (e.g. { date, time }).
  // A tableId or userId that does not exist throws 'SQLITE_CONSTRAINT_FOREIGNKEY'.
  function update(id, fields) {
    const keys = Object.keys(fields).filter(key => key in SET && fields[key] !== undefined);
    if (keys.length === 0) return findById(id);
    const sql = `UPDATE reservations SET ${keys.map(key => SET[key]).join(', ')} WHERE id = ?`;
    const info = db.prepare(sql).run(...keys.map(key => fields[key]), id);
    return info.changes === 0 ? null : findById(id);
  }

  function remove(id) {
    return del.run(id).changes > 0;
  }

  return { findAll, findById, findByUserId, create, update, remove };
}
