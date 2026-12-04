// Order items model: the only code that runs SQL on the order_items table (the dishes inside an order).
// API { id, orderId, dishId, quantity, unitPrice } <-> order_id, dish_id, unit_price.

const SELECT = `
  SELECT id, order_id AS orderId, dish_id AS dishId, quantity, unit_price AS unitPrice
  FROM order_items`;

const SET = {
  orderId: 'order_id = ?',
  dishId: 'dish_id = ?',
  quantity: 'quantity = ?',
  unitPrice: 'unit_price = ?',
};

export function createOrderItemsModel(db) {
  const all = db.prepare(`${SELECT} ORDER BY id`);
  const byOrder = db.prepare(`${SELECT} WHERE order_id = ? ORDER BY id`);
  const byId = db.prepare(`${SELECT} WHERE id = ?`);
  const insert = db.prepare(
    'INSERT INTO order_items (order_id, dish_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
  );
  const del = db.prepare('DELETE FROM order_items WHERE id = ?');

  // filters: { orderId } to get the lines of one order
  function findAll(filters = {}) {
    return filters.orderId !== undefined ? byOrder.all(filters.orderId) : all.all();
  }

  function findById(id) {
    return byId.get(id) ?? null;
  }

  // unitPrice: the dish price at the moment of ordering, copied by the caller.
  function create(fields) {
    const info = insert.run(fields.orderId, fields.dishId, fields.quantity, fields.unitPrice);
    return findById(info.lastInsertRowid);
  }

  function update(id, fields) {
    const keys = Object.keys(fields).filter(key => key in SET && fields[key] !== undefined);
    if (keys.length === 0) return findById(id);
    const sql = `UPDATE order_items SET ${keys.map(key => SET[key]).join(', ')} WHERE id = ?`;
    const info = db.prepare(sql).run(...keys.map(key => fields[key]), id);
    return info.changes === 0 ? null : findById(id);
  }

  function remove(id) {
    return del.run(id).changes > 0;
  }

  return { findAll, findById, create, update, remove };
}
