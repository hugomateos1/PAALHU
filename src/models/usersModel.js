// Users model: the only code that runs SQL on the users table.
// The API sees { id, name, email, role }. passwordHash is returned ONLY by findByEmail,
// which the login needs to compare the password with bcrypt; no other method returns it.

const SELECT = 'SELECT id, name, email, role FROM users';

const SET = {
  name: 'name = ?',
  email: 'email = ?',
  passwordHash: 'password_hash = ?',
  role: 'role = ?',
};

export function createUsersModel(db) {
  const all = db.prepare(`${SELECT} ORDER BY id`);
  const byId = db.prepare(`${SELECT} WHERE id = ?`);
  const byEmail = db.prepare(
    'SELECT id, name, email, password_hash AS passwordHash, role FROM users WHERE email = ?',
  );
  const insert = db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)');
  const del = db.prepare('DELETE FROM users WHERE id = ?');

  function findAll() {
    return all.all();
  }

  function findById(id) {
    return byId.get(id) ?? null;
  }

  // The email column is COLLATE NOCASE, so Hugo@Example.com finds hugo@example.com.
  function findByEmail(email) {
    return byEmail.get(email) ?? null;
  }

  // fields.passwordHash must already be a bcrypt hash (bcrypt.hash runs before the model).
  function create(fields) {
    const info = insert.run(fields.name, fields.email, fields.passwordHash, fields.role);
    return findById(info.lastInsertRowid);
  }

  function update(id, fields) {
    const keys = Object.keys(fields).filter(key => key in SET && fields[key] !== undefined);
    if (keys.length === 0) return findById(id);
    const sql = `UPDATE users SET ${keys.map(key => SET[key]).join(', ')} WHERE id = ?`;
    const info = db.prepare(sql).run(...keys.map(key => fields[key]), id);
    return info.changes === 0 ? null : findById(id);
  }

  // Their reservations and orders keep existing with user_id = NULL; their reviews are deleted.
  function remove(id) {
    return del.run(id).changes > 0;
  }

  return { findAll, findById, findByEmail, create, update, remove };
}
