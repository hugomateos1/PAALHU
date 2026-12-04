// Reviews model: the only code that runs SQL on the reviews table.
// API { id, author, rating, comment, published: true, userId } <-> published 0/1, user_id.

const SELECT = 'SELECT id, author, rating, comment, published, user_id AS userId FROM reviews';

const SET = {
  author: 'author = ?',
  rating: 'rating = ?',
  comment: 'comment = ?',
  published: 'published = ?',
  userId: 'user_id = ?',
};

const toDb = value => (typeof value === 'boolean' ? (value ? 1 : 0) : value);

function toApi(row) {
  if (!row) return null;
  return { ...row, published: row.published === 1 };
}

export function createReviewsModel(db) {
  const all = db.prepare(`${SELECT} ORDER BY id`);
  const byId = db.prepare(`${SELECT} WHERE id = ?`);
  const insert = db.prepare(
    'INSERT INTO reviews (author, rating, comment, published, user_id) VALUES (?, ?, ?, ?, ?)',
  );
  const del = db.prepare('DELETE FROM reviews WHERE id = ?');

  function findAll() {
    return all.all().map(toApi);
  }

  function findById(id) {
    return toApi(byId.get(id));
  }

  function create(fields) {
    const info = insert.run(
      fields.author, fields.rating, fields.comment, toDb(fields.published), fields.userId ?? null,
    );
    return findById(info.lastInsertRowid);
  }

  function update(id, fields) {
    const keys = Object.keys(fields).filter(key => key in SET && fields[key] !== undefined);
    if (keys.length === 0) return findById(id);
    const sql = `UPDATE reviews SET ${keys.map(key => SET[key]).join(', ')} WHERE id = ?`;
    const info = db.prepare(sql).run(...keys.map(key => toDb(fields[key])), id);
    return info.changes === 0 ? null : findById(id);
  }

  function remove(id) {
    return del.run(id).changes > 0;
  }

  return { findAll, findById, create, update, remove };
}
