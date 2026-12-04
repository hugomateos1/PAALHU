// Customers model: the only code that runs SQL on the customers table.
// API { id, name, email, phone, newsletter: true } <-> newsletter 0/1.

const SELECT = 'SELECT id, name, email, phone, newsletter FROM customers';

const SET = {
  name: 'name = ?',
  email: 'email = ?',
  phone: 'phone = ?',
  newsletter: 'newsletter = ?',
};

const toDb = value => (typeof value === 'boolean' ? (value ? 1 : 0) : value);

function toApi(row) {
  if (!row) return null;
  return { ...row, newsletter: row.newsletter === 1 };
}

export function createCustomersModel(db) {
  const all = db.prepare(`${SELECT} ORDER BY id`);
  const byId = db.prepare(`${SELECT} WHERE id = ?`);
  const insert = db.prepare('INSERT INTO customers (name, email, phone, newsletter) VALUES (?, ?, ?, ?)');
  const del = db.prepare('DELETE FROM customers WHERE id = ?');

  function findAll() {
    return all.all().map(toApi);
  }

  function findById(id) {
    return toApi(byId.get(id));
  }

  // A repeated email throws an error with code 'SQLITE_CONSTRAINT_UNIQUE'.
  function create(fields) {
    const info = insert.run(fields.name, fields.email, fields.phone, toDb(fields.newsletter));
    return findById(info.lastInsertRowid);
  }

  function update(id, fields) {
    const keys = Object.keys(fields).filter(key => key in SET && fields[key] !== undefined);
    if (keys.length === 0) return findById(id);
    const sql = `UPDATE customers SET ${keys.map(key => SET[key]).join(', ')} WHERE id = ?`;
    const info = db.prepare(sql).run(...keys.map(key => toDb(fields[key])), id);
    return info.changes === 0 ? null : findById(id);
  }

  function remove(id) {
    return del.run(id).changes > 0;
  }

  return { findAll, findById, create, update, remove };
}
