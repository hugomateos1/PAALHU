// Drinks model: the only code that runs SQL on the drinks table.
// API { id, name, type, price, alcoholic: false } <-> table with alcoholic 0/1.

const SELECT = 'SELECT id, name, type, price, alcoholic FROM drinks';

const SET = {
  name: 'name = ?',
  type: 'type = ?',
  price: 'price = ?',
  alcoholic: 'alcoholic = ?',
};

const toDb = value => (typeof value === 'boolean' ? (value ? 1 : 0) : value);

function toApi(row) {
  if (!row) return null;
  return { ...row, alcoholic: row.alcoholic === 1 };
}

const likeText = text => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

export function createDrinksModel(db) {
  const all = db.prepare(`${SELECT} ORDER BY id`);
  const search = db.prepare(`${SELECT} WHERE name LIKE ? ESCAPE '\\' ORDER BY id`);
  const byId = db.prepare(`${SELECT} WHERE id = ?`);
  const insert = db.prepare('INSERT INTO drinks (name, type, price, alcoholic) VALUES (?, ?, ?, ?)');
  const del = db.prepare('DELETE FROM drinks WHERE id = ?');

  // filters: { search } (part of the name, case-insensitive)
  function findAll(filters = {}) {
    const rows = filters.search !== undefined ? search.all(likeText(filters.search)) : all.all();
    return rows.map(toApi);
  }

  function findById(id) {
    return toApi(byId.get(id));
  }

  function create(fields) {
    const info = insert.run(fields.name, fields.type, fields.price, toDb(fields.alcoholic));
    return findById(info.lastInsertRowid);
  }

  function update(id, fields) {
    const keys = Object.keys(fields).filter(key => key in SET && fields[key] !== undefined);
    if (keys.length === 0) return findById(id);
    const sql = `UPDATE drinks SET ${keys.map(key => SET[key]).join(', ')} WHERE id = ?`;
    const info = db.prepare(sql).run(...keys.map(key => toDb(fields[key])), id);
    return info.changes === 0 ? null : findById(id);
  }

  function remove(id) {
    return del.run(id).changes > 0;
  }

  return { findAll, findById, create, update, remove };
}
