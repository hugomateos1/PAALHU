// Set menus model: the only code that runs SQL on the set_menus table.
// API { id, name, price, service, weekdaysOnly: true, active: true } <-> weekdays_only, active as 0/1.

const SELECT = 'SELECT id, name, price, service, weekdays_only AS weekdaysOnly, active FROM set_menus';

const SET = {
  name: 'name = ?',
  price: 'price = ?',
  service: 'service = ?',
  weekdaysOnly: 'weekdays_only = ?',
  active: 'active = ?',
};

const toDb = value => (typeof value === 'boolean' ? (value ? 1 : 0) : value);

function toApi(row) {
  if (!row) return null;
  return { ...row, weekdaysOnly: row.weekdaysOnly === 1, active: row.active === 1 };
}

export function createSetMenusModel(db) {
  const all = db.prepare(`${SELECT} ORDER BY id`);
  const byId = db.prepare(`${SELECT} WHERE id = ?`);
  const insert = db.prepare(
    'INSERT INTO set_menus (name, price, service, weekdays_only, active) VALUES (?, ?, ?, ?, ?)',
  );
  const del = db.prepare('DELETE FROM set_menus WHERE id = ?');

  function findAll() {
    return all.all().map(toApi);
  }

  function findById(id) {
    return toApi(byId.get(id));
  }

  function create(fields) {
    const info = insert.run(
      fields.name, fields.price, fields.service, toDb(fields.weekdaysOnly), toDb(fields.active),
    );
    return findById(info.lastInsertRowid);
  }

  function update(id, fields) {
    const keys = Object.keys(fields).filter(key => key in SET && fields[key] !== undefined);
    if (keys.length === 0) return findById(id);
    const sql = `UPDATE set_menus SET ${keys.map(key => SET[key]).join(', ')} WHERE id = ?`;
    const info = db.prepare(sql).run(...keys.map(key => toDb(fields[key])), id);
    return info.changes === 0 ? null : findById(id);
  }

  function remove(id) {
    return del.run(id).changes > 0;
  }

  return { findAll, findById, create, update, remove };
}
