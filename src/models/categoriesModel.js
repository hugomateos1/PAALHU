// Categories model: the only code that runs SQL on the categories table.
// GET /api/categories fills the category <select> with findAll().

const SELECT = 'SELECT id, name FROM categories';

export function createCategoriesModel(db) {
  const all = db.prepare(`${SELECT} ORDER BY id`);
  const byId = db.prepare(`${SELECT} WHERE id = ?`);
  const insert = db.prepare('INSERT INTO categories (name) VALUES (?)');
  const rename = db.prepare('UPDATE categories SET name = ? WHERE id = ?');
  const del = db.prepare('DELETE FROM categories WHERE id = ?');

  function findAll() {
    return all.all();
  }

  function findById(id) {
    return byId.get(id) ?? null;
  }

  function create(fields) {
    const info = insert.run(fields.name);
    return findById(info.lastInsertRowid);
  }

  function update(id, fields) {
    if (fields.name === undefined) return findById(id);
    return rename.run(fields.name, id).changes === 0 ? null : findById(id);
  }

  // A category that still has dishes cannot be deleted (ON DELETE RESTRICT):
  // SQLite throws an error with code 'SQLITE_CONSTRAINT_TRIGGER' (that is how it reports RESTRICT).
  function remove(id) {
    return del.run(id).changes > 0;
  }

  return { findAll, findById, create, update, remove };
}
