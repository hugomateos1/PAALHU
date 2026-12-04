-- seed.sql: demo data. Run by `npm run db:reset` after the migrations, on an empty database.
-- Rows 1..n of each table are the demo data of the old in-memory store (same ids, same values).
-- The rows marked "extra" were added so the filters, /stats and the foreign keys have something to show.
-- People, emails and phones are made up.

-- ---------- categories (ids in menu order) ----------
INSERT INTO categories (id, name) VALUES
  (1, 'starters'),
  (2, 'curries'),
  (3, 'vegetarian'),
  (4, 'rice'),
  (5, 'breads'),
  (6, 'desserts');

-- ---------- dishes (category_id: 1 starters, 2 curries, 3 vegetarian, 4 rice, 5 breads, 6 desserts) ----------
INSERT INTO dishes (id, name, category_id, price, spice_level, vegetarian, available) VALUES
  (1,  'Vegetable samosa',      1, 4.90,  1, 1, 1),
  (2,  'Onion bhaji',           1, 4.90,  1, 1, 1),
  (3,  'Chicken pakora',        1, 5.90,  1, 0, 1),
  (4,  'Papadum with chutneys', 1, 3.50,  0, 1, 1),
  (5,  'Chicken tikka',         1, 6.90,  2, 0, 1),
  (6,  'Chicken tikka masala',  2, 12.90, 2, 0, 1),
  (7,  'Chicken korma',         2, 12.50, 1, 0, 1),
  (8,  'Madras curry',          2, 12.90, 4, 0, 1),
  (9,  'Vindaloo',              2, 13.50, 5, 0, 1),
  (10, 'Lamb rogan josh',       2, 14.90, 3, 0, 1),
  (11, 'Butter chicken',        2, 12.90, 1, 0, 1),
  (12, 'Prawn biryani',         2, 14.50, 2, 0, 1),
  (13, 'Palak paneer',          3, 11.50, 1, 1, 1),
  (14, 'Chana masala',          3, 10.50, 2, 1, 1),
  (15, 'Dal tadka',             3, 10.50, 1, 1, 1),
  (16, 'Vegetable korma',       3, 11.50, 1, 1, 1),
  (17, 'Basmati rice',          4, 2.90,  0, 1, 1),
  (18, 'Pilau rice',            4, 3.50,  0, 1, 1),
  (19, 'Jeera rice',            4, 3.50,  0, 1, 1),
  (20, 'Vegetable biryani',     4, 9.90,  2, 1, 1),
  (21, 'Plain naan',            5, 2.50,  0, 1, 1),
  (22, 'Garlic naan',           5, 3.00,  0, 1, 1),
  (23, 'Cheese naan',           5, 3.50,  0, 1, 1),
  (24, 'Peshwari naan',         5, 3.50,  0, 1, 1),
  (25, 'Tandoori roti',         5, 2.00,  0, 1, 1),
  (26, 'Paratha',               5, 3.00,  0, 1, 1),
  (27, 'Gulab jamun',           6, 4.50,  0, 1, 1),
  (28, 'Rasmalai',              6, 4.90,  0, 1, 1),
  (29, 'Gajar halwa',           6, 4.50,  0, 1, 1),
  -- extra: unavailable dishes, so ?available=false and stats.available are not trivial
  (30, 'Lamb seekh kebab',      1, 6.50,  3, 0, 0),
  (31, 'Goan fish curry',       2, 13.90, 3, 0, 0),
  (32, 'Mango kulfi',           6, 4.50,  0, 1, 0);

-- ---------- drinks ----------
INSERT INTO drinks (id, name, type, price, alcoholic) VALUES
  (1, 'Mango lassi',     'lassi',      3.50, 0),
  (2, 'Sweet lassi',     'lassi',      3.00, 0),
  (3, 'Salted lassi',    'lassi',      3.00, 0),
  (4, 'Masala chai',     'tea',        2.50, 0),
  (5, 'Fresh lime soda', 'soft-drink', 3.00, 0),
  -- extra: the two drink types that had no rows, and one alcoholic drink
  (6, 'Kingfisher beer', 'beer',       3.90, 1),
  (7, 'Mineral water',   'water',      2.00, 0);

-- ---------- set menus ----------
INSERT INTO set_menus (id, name, price, service, weekdays_only, active) VALUES
  (1, 'Set menu', 12.90, 'lunch', 1, 1);

-- ---------- tables ----------
INSERT INTO tables (id, code, seats, joinable, active) VALUES
  (1,  'M1',  2, 1, 1),
  (2,  'M2',  2, 1, 1),
  (3,  'M3',  2, 1, 1),
  (4,  'M4',  2, 1, 1),
  (5,  'M5',  2, 1, 1),
  (6,  'M6',  2, 1, 1),
  (7,  'M7',  4, 1, 1),
  (8,  'M8',  4, 1, 1),
  (9,  'M9',  4, 1, 1),
  (10, 'M10', 4, 1, 1),
  (11, 'M11', 4, 1, 1),
  (12, 'M12', 4, 1, 1),
  (13, 'M13', 4, 1, 1);

-- ---------- customers ----------
INSERT INTO customers (id, name, email, phone, newsletter) VALUES
  (1, 'Ana López',    'ana.lopez@example.com',    '600111222', 1),
  (2, 'Marco Rossi',  'marco.rossi@example.com',  '600333444', 0),
  (3, 'Lucía Martín', 'lucia.martin@example.com', '600555666', 1);

-- ---------- users (3 staff = the team, 1 customer) ----------
-- Replace each placeholder with the bcrypt hash of that user's demo password.
-- Until then `npm run db:reset` stops with "CHECK constraint failed", on purpose.
INSERT INTO users (id, name, email, password_hash, role) VALUES
  (1, 'Hugo',          'hugo@example.com',     'REPLACE_WITH_BCRYPT_HASH_HUGO',     'staff'),
  (2, 'Pablo',         'pablo@example.com',    'REPLACE_WITH_BCRYPT_HASH_PABLO',    'staff'),
  (3, 'Álvaro',        'alvaro@example.com',   'REPLACE_WITH_BCRYPT_HASH_ALVARO',   'staff'),
  (4, 'Demo Customer', 'customer@example.com', 'REPLACE_WITH_BCRYPT_HASH_CUSTOMER', 'customer');

-- ---------- reservations (table_id and user_id NULL for the old rows) ----------
INSERT INTO reservations (id, name, phone, date, time, guests, status, notes, table_id, user_id) VALUES
  (1, 'Ana López',     '600111222', '2026-11-20', '21:00', 4, 'confirmed', 'One guest is allergic to nuts.', NULL, NULL),
  (2, 'Marco Rossi',   '600333444', '2026-11-21', '14:00', 2, 'confirmed', '',                               NULL, NULL),
  (3, 'Pedro Gil',     '600777888', '2026-11-02', '20:30', 6, 'no-show',   '',                               NULL, NULL),
  -- extra: a booking with a table and an account, to see both foreign keys filled
  (4, 'Demo Customer', '600999000', '2026-12-12', '20:00', 3, 'confirmed', '',                               7,    4);

-- ---------- orders ----------
INSERT INTO orders (id, name, phone, type, address, total, status, user_id) VALUES
  (1, 'Lucía Martín',  '600555666', 'delivery', 'Calle de Pirineos 20, 3ºB, Madrid', 28.30, 'delivered', NULL),
  (2, 'Marco Rossi',   '600333444', 'takeaway', '',                                  17.40, 'ready',     NULL),
  -- extra: an order with lines; total = 12.90 + 2 x 3.00 + 2.90 = 21.80
  (3, 'Demo Customer', '600999000', 'takeaway', '',                                  21.80, 'received',  4);

-- ---------- order items (orders 1 and 2 have none yet) ----------
INSERT INTO order_items (id, order_id, dish_id, quantity, unit_price) VALUES
  (1, 3, 6,  1, 12.90),
  (2, 3, 22, 2, 3.00),
  (3, 3, 17, 1, 2.90);

-- ---------- reviews ----------
INSERT INTO reviews (id, author, rating, comment, published, user_id) VALUES
  (1, 'Ana L.',   5, 'The best butter chicken in Madrid. Lovely family.',      1, NULL),
  (2, 'Marco R.', 4, 'Great naan and quick takeaway. A bit noisy on Fridays.', 1, NULL),
  (3, 'Guest',    2, 'Waited too long for our table.',                         0, NULL),
  -- extra: a review written from an account (deleted with the account: ON DELETE CASCADE)
  (4, 'Demo C.',  5, 'Ordered for takeaway, ready on time and still hot.',     0, 4);
