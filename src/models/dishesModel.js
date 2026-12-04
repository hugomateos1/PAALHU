// Dishes model: the only code that runs SQL on the dishes table.
// The API sees { id, name, category: 'curries', price, spiceLevel, vegetarian: true, available: true };
// the table stores category_id, spice_level and 0/1 booleans.
// Every value goes through a ? placeholder.

const SELECT = `
  SELECT d.id, d.name, c.name AS category, d.price, d.spice_level AS spiceLevel,
         d.vegetarian, d.available
  FROM dishes d
  JOIN categories c ON c.id = d.category_id`;

// The SET piece for each field the API may change. The text comes from here, never from the request.
const SET = {
  name: 'name = ?',
  category: 'category_id = (SELECT id FROM categories WHERE name = ?)',
  price: 'price = ?',
  spiceLevel: 'spice_level = ?',
  vegetarian: 'vegetarian = ?',
  available: 'available = ?',
};

const toDb = value => (typeof value === 'boolean' ? (value ? 1 : 0) : value);

function toApi(row) {
  if (!row) return null;
  return { ...row, vegetarian: row.vegetarian === 1, available: row.available === 1 };
}

// For LIKE: % and _ typed by the user are searched as plain characters, not as wildcards.
const likeText = text => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

export function createDishesModel(db) {
  const byId = db.prepare(`${SELECT} WHERE d.id = ?`);
  const insert = db.prepare(`
    INSERT INTO dishes (name, category_id, price, spice_level, vegetarian, available)
    VALUES (?, (SELECT id FROM categories WHERE name = ?), ?, ?, ?, ?)`);
  const del = db.prepare('DELETE FROM dishes WHERE id = ?');
  const totals = db.prepare(`
    SELECT COUNT(*)                         AS total,
           COALESCE(SUM(vegetarian), 0)     AS vegetarian,
           COALESCE(SUM(available), 0)      AS available,
           COALESCE(ROUND(AVG(price), 2), 0) AS averagePrice
    FROM dishes`);
  const perCategory = db.prepare(`
    SELECT c.name, COUNT(d.id) AS count
    FROM categories c
    LEFT JOIN dishes d ON d.category_id = c.id
    GROUP BY c.id
    ORDER BY c.id`);

  // filters (already checked by validateDishQuery): { search, category, spiceLevel, vegetarian, available }
  function findAll(filters = {}) {
    const where = [];
    const params = [];
    if (filters.search !== undefined) {
      where.push("d.name LIKE ? ESCAPE '\\'");
      params.push(likeText(filters.search));
    }
    if (filters.category !== undefined) {
      where.push('c.name = ?');
      params.push(filters.category);
    }
    if (filters.spiceLevel !== undefined) {
      where.push('d.spice_level = ?');
      params.push(filters.spiceLevel);
    }
    if (filters.vegetarian !== undefined) {
      where.push('d.vegetarian = ?');
      params.push(toDb(filters.vegetarian));
    }
    if (filters.available !== undefined) {
      where.push('d.available = ?');
      params.push(toDb(filters.available));
    }
    const whereSql = where.length > 0 ? ` WHERE ${where.join(' AND ')}` : '';
    return db.prepare(`${SELECT}${whereSql} ORDER BY d.id`).all(...params).map(toApi);
  }

  function findById(id) {
    return toApi(byId.get(id));
  }

  function create(fields) {
    const info = insert.run(
      fields.name, fields.category, fields.price, fields.spiceLevel,
      toDb(fields.vegetarian), toDb(fields.available),
    );
    return findById(info.lastInsertRowid);
  }

  // Changes only the fields that are given (works for PUT and PATCH).
  function update(id, fields) {
    const keys = Object.keys(fields).filter(key => key in SET && fields[key] !== undefined);
    if (keys.length === 0) return findById(id);
    const sql = `UPDATE dishes SET ${keys.map(key => SET[key]).join(', ')} WHERE id = ?`;
    const info = db.prepare(sql).run(...keys.map(key => toDb(fields[key])), id);
    return info.changes === 0 ? null : findById(id);
  }

  function remove(id) {
    return del.run(id).changes > 0;
  }

  // { total, vegetarian, available, averagePrice, byCategory: { starters: 6, ..., desserts: 4 } }
  function stats() {
    const row = totals.get();
    const byCategory = {};
    for (const { name, count } of perCategory.all()) byCategory[name] = count;
    return { ...row, byCategory };
  }

  return { findAll, findById, create, update, remove, stats };
}
