// Orders model: the only code that runs SQL on the orders table.
// API { id, name, phone, type, address, total, status, userId } <-> user_id.
// The dishes inside an order are in orderItemsModel.

const SELECT = 'SELECT id, name, phone, type, address, total, status, user_id AS userId FROM orders';

const SET = {
  name: 'name = ?',
  phone: 'phone = ?',
  type: 'type = ?',
  address: 'address = ?',
  total: 'total = ?',
  status: 'status = ?',
  userId: 'user_id = ?',
};

export function createOrdersModel(db) {
  const all = db.prepare(`${SELECT} ORDER BY id`);
  const byId = db.prepare(`${SELECT} WHERE id = ?`);
  const insert = db.prepare(`
    INSERT INTO orders (name, phone, type, address, total, status, user_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)`);
  const del = db.prepare('DELETE FROM orders WHERE id = ?');

  function findAll() {
    return all.all();
  }

  function findById(id) {
    return byId.get(id) ?? null;
  }

  function create(fields) {
    const info = insert.run(
      fields.name, fields.phone, fields.type, fields.address ?? '', fields.total, fields.status,
      fields.userId ?? null,
    );
    return findById(info.lastInsertRowid);
  }

  function update(id, fields) {
    const keys = Object.keys(fields).filter(key => key in SET && fields[key] !== undefined);
    if (keys.length === 0) return findById(id);
    const sql = `UPDATE orders SET ${keys.map(key => SET[key]).join(', ')} WHERE id = ?`;
    const info = db.prepare(sql).run(...keys.map(key => fields[key]), id);
    return info.changes === 0 ? null : findById(id);
  }

  // Its order_items rows are deleted with it (ON DELETE CASCADE).
  function remove(id) {
    return del.run(id).changes > 0;
  }

  return { findAll, findById, create, update, remove };
}
