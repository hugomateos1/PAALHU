# Part A — prompt 1 (schema + models)

Status: DRAFT. Review and edit it before sending. The version you send is the one quoted in full in the report.
Send it in a NEW conversation and save a share link or screenshots: that is the evidence for Part D.

---

## Role and context

You are a backend developer helping a student team. We have an Express 5 API (Node 24, ES modules) for PAALHU,
an Indian restaurant in Madrid. Today the data lives in an in-memory store (`src/data/store.js`) with the functions
`getAll`, `getById`, `create`, `update`, `remove`. We are replacing it with SQLite using `better-sqlite3`
(synchronous API), following this layout:

```
migrations/001_init.sql        all resource tables
migrations/002_users.sql       the users table, in its own migration
seed.sql                       demo rows + 4 demo users
src/db/connection.js           opens DATABASE_FILE (from .env) once, turns on PRAGMA foreign_keys = ON
src/db/migrate.js              runs pending migrations in order, remembers which ran (schema_migrations table); --reset deletes the file and also runs seed.sql
src/models/index.js            hands the connection to every model
src/models/<resource>Model.js  the only code that runs SQL
```

Request path: routes → controllers → models → database. Validation stays in `src/validators/` and runs before the model.

## Our real input

### Resources (fields and rules, exactly as our validators enforce them)

dishes (main resource)
| Field | Type | Rules |
|---|---|---|
| id | integer | server-generated |
| name | text | required, 2–60 characters |
| category | → categories | one of `starters`, `curries`, `vegetarian`, `rice`, `breads`, `desserts` |
| price | number | 0.50 to 50.00 |
| spiceLevel | integer | 0 to 5 |
| vegetarian | boolean | |
| available | boolean | |

categories (NEW, lookup table so the category `<select>` comes from the API)
| Field | Type | Rules |
|---|---|---|
| id | integer | |
| name | text | required, unique: `starters`, `curries`, `vegetarian`, `rice`, `breads`, `desserts` |

drinks
| Field | Type | Rules |
|---|---|---|
| id | integer | |
| name | text | required, 2–60 characters |
| type | text | one of `lassi`, `tea`, `soft-drink`, `beer`, `water` |
| price | number | 0.50 to 20.00 |
| alcoholic | boolean | |

setMenus
| Field | Type | Rules |
|---|---|---|
| id | integer | |
| name | text | required, 2–60 characters |
| price | number | 5.00 to 60.00 |
| service | text | one of `lunch`, `dinner` |
| weekdaysOnly | boolean | |
| active | boolean | |

tables
| Field | Type | Rules |
|---|---|---|
| id | integer | |
| code | text | required, unique, `M` followed by a number (`M7`) |
| seats | integer | 1 to 10 |
| joinable | boolean | |
| active | boolean | |

customers
| Field | Type | Rules |
|---|---|---|
| id | integer | |
| name | text | required, 3–50 characters |
| email | text | required, unique, at most 100 characters |
| phone | text | required, exactly 9 digits |
| newsletter | boolean | |

reservations
| Field | Type | Rules |
|---|---|---|
| id | integer | |
| name | text | required, 3–50 characters |
| phone | text | required, 9 digits |
| date | text | `YYYY-MM-DD` |
| time | text | `HH:MM`, 24 h |
| guests | integer | 1 to 12 |
| status | text | one of `confirmed`, `seated`, `cancelled`, `no-show` |
| notes | text | optional, at most 500 characters, '' when empty |
| tableId | → tables | optional (NULL until staff assign a table) |
| userId | → users | optional (NULL when booked without an account) |

orders
| Field | Type | Rules |
|---|---|---|
| id | integer | |
| name | text | required, 3–50 characters |
| phone | text | required, 9 digits |
| type | text | one of `takeaway`, `delivery` |
| address | text | required for `delivery`, '' for `takeaway`, at most 200 characters |
| total | number | 0.50 to 500.00 |
| status | text | one of `received`, `confirmed`, `ready`, `delivered`, `cancelled` |
| userId | → users | optional |

order_items (NEW, the dishes inside an order)
| Field | Type | Rules |
|---|---|---|
| id | integer | |
| orderId | → orders | required |
| dishId | → dishes | required |
| quantity | integer | at least 1 |
| unitPrice | number | the dish price when ordered (prices can change later) |

reviews
| Field | Type | Rules |
|---|---|---|
| id | integer | |
| author | text | required, 2–50 characters |
| rating | integer | 1 to 5 |
| comment | text | required, 5–500 characters |
| published | boolean | |
| userId | → users | optional (the account that wrote it) |

users (in `002_users.sql`)
| Field | Type | Rules |
|---|---|---|
| id | integer | |
| name | text | required, 3–50 characters |
| email | text | required, unique |
| passwordHash | text | required, a bcrypt hash, never the password |
| role | text | `staff` or `customer` |

### Relationships and ON DELETE (our decisions)

| Foreign key | ON DELETE | Reason |
|---|---|---|
| dishes.category → categories | RESTRICT | a category that still has dishes cannot be deleted |
| reservations.tableId → tables | SET NULL | removing a table must not erase bookings |
| reservations.userId → users | SET NULL | the booking history stays if an account is deleted |
| orders.userId → users | SET NULL | same |
| order_items.orderId → orders | CASCADE | an order's lines go with it |
| order_items.dishId → dishes | RESTRICT | a dish that was ordered cannot be deleted (mark it unavailable instead) |
| reviews.userId → users | CASCADE | an account's reviews go with it |

### Endpoint matrix

Every resource (`dishes`, `drinks`, `setMenus`, `tables`, `customers`, `reservations`, `orders`, `reviews`):
`GET /api/<r>` 200 · `GET /api/<r>/:id` 200/404 · `POST /api/<r>` 201/400 · `PUT /api/<r>/:id` 200/400/404 · `DELETE /api/<r>/:id` 204/404

Also:
- `GET /api/dishes?search=&category=&spiceLevel=&vegetarian=&available=` (filters combine; search = part of the name, case-insensitive)
- `GET /api/dishes/stats` → `{ total, vegetarian, available, averagePrice (2 decimals, 0 if none), byCategory: { <every category>: count, including 0 } }`
- `GET /api/drinks?search=`
- `GET /api/categories`
- `PATCH /api/reservations/:id` (change only some fields, e.g. date and time)

The API speaks camelCase JSON (`spiceLevel`, `weekdaysOnly`, `tableId`) and real booleans (`true`/`false`).

### Current demo data

This is the data object from `src/data/store.js`, the demo data that `seed.sql` must reproduce
(same ids, same values):

```js
const data = {
  dishes: [
    { id: 1,  name: 'Vegetable samosa',      category: 'starters',   price: 4.90,  spiceLevel: 1, vegetarian: true,  available: true },
    { id: 2,  name: 'Onion bhaji',           category: 'starters',   price: 4.90,  spiceLevel: 1, vegetarian: true,  available: true },
    { id: 3,  name: 'Chicken pakora',        category: 'starters',   price: 5.90,  spiceLevel: 1, vegetarian: false, available: true },
    { id: 4,  name: 'Papadum with chutneys', category: 'starters',   price: 3.50,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 5,  name: 'Chicken tikka',         category: 'starters',   price: 6.90,  spiceLevel: 2, vegetarian: false, available: true },
    { id: 6,  name: 'Chicken tikka masala',  category: 'curries',    price: 12.90, spiceLevel: 2, vegetarian: false, available: true },
    { id: 7,  name: 'Chicken korma',         category: 'curries',    price: 12.50, spiceLevel: 1, vegetarian: false, available: true },
    { id: 8,  name: 'Madras curry',          category: 'curries',    price: 12.90, spiceLevel: 4, vegetarian: false, available: true },
    { id: 9,  name: 'Vindaloo',              category: 'curries',    price: 13.50, spiceLevel: 5, vegetarian: false, available: true },
    { id: 10, name: 'Lamb rogan josh',       category: 'curries',    price: 14.90, spiceLevel: 3, vegetarian: false, available: true },
    { id: 11, name: 'Butter chicken',        category: 'curries',    price: 12.90, spiceLevel: 1, vegetarian: false, available: true },
    { id: 12, name: 'Prawn biryani',         category: 'curries',    price: 14.50, spiceLevel: 2, vegetarian: false, available: true },
    { id: 13, name: 'Palak paneer',          category: 'vegetarian', price: 11.50, spiceLevel: 1, vegetarian: true,  available: true },
    { id: 14, name: 'Chana masala',          category: 'vegetarian', price: 10.50, spiceLevel: 2, vegetarian: true,  available: true },
    { id: 15, name: 'Dal tadka',             category: 'vegetarian', price: 10.50, spiceLevel: 1, vegetarian: true,  available: true },
    { id: 16, name: 'Vegetable korma',       category: 'vegetarian', price: 11.50, spiceLevel: 1, vegetarian: true,  available: true },
    { id: 17, name: 'Basmati rice',          category: 'rice',       price: 2.90,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 18, name: 'Pilau rice',            category: 'rice',       price: 3.50,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 19, name: 'Jeera rice',            category: 'rice',       price: 3.50,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 20, name: 'Vegetable biryani',     category: 'rice',       price: 9.90,  spiceLevel: 2, vegetarian: true,  available: true },
    { id: 21, name: 'Plain naan',            category: 'breads',     price: 2.50,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 22, name: 'Garlic naan',           category: 'breads',     price: 3.00,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 23, name: 'Cheese naan',           category: 'breads',     price: 3.50,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 24, name: 'Peshwari naan',         category: 'breads',     price: 3.50,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 25, name: 'Tandoori roti',         category: 'breads',     price: 2.00,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 26, name: 'Paratha',               category: 'breads',     price: 3.00,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 27, name: 'Gulab jamun',           category: 'desserts',   price: 4.50,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 28, name: 'Rasmalai',              category: 'desserts',   price: 4.90,  spiceLevel: 0, vegetarian: true,  available: true },
    { id: 29, name: 'Gajar halwa',           category: 'desserts',   price: 4.50,  spiceLevel: 0, vegetarian: true,  available: true },
  ],

  drinks: [
    { id: 1, name: 'Mango lassi',     type: 'lassi',      price: 3.50, alcoholic: false },
    { id: 2, name: 'Sweet lassi',     type: 'lassi',      price: 3.00, alcoholic: false },
    { id: 3, name: 'Salted lassi',    type: 'lassi',      price: 3.00, alcoholic: false },
    { id: 4, name: 'Masala chai',     type: 'tea',        price: 2.50, alcoholic: false },
    { id: 5, name: 'Fresh lime soda', type: 'soft-drink', price: 3.00, alcoholic: false },
  ],

  setMenus: [
    { id: 1, name: 'Set menu', price: 12.90, service: 'lunch', weekdaysOnly: true, active: true },
  ],

  tables: [
    { id: 1,  code: 'M1',  seats: 2, joinable: true, active: true },
    { id: 2,  code: 'M2',  seats: 2, joinable: true, active: true },
    { id: 3,  code: 'M3',  seats: 2, joinable: true, active: true },
    { id: 4,  code: 'M4',  seats: 2, joinable: true, active: true },
    { id: 5,  code: 'M5',  seats: 2, joinable: true, active: true },
    { id: 6,  code: 'M6',  seats: 2, joinable: true, active: true },
    { id: 7,  code: 'M7',  seats: 4, joinable: true, active: true },
    { id: 8,  code: 'M8',  seats: 4, joinable: true, active: true },
    { id: 9,  code: 'M9',  seats: 4, joinable: true, active: true },
    { id: 10, code: 'M10', seats: 4, joinable: true, active: true },
    { id: 11, code: 'M11', seats: 4, joinable: true, active: true },
    { id: 12, code: 'M12', seats: 4, joinable: true, active: true },
    { id: 13, code: 'M13', seats: 4, joinable: true, active: true },
  ],

  // Example rows (made-up people) so the lists aren't empty when testing.
  customers: [
    { id: 1, name: 'Ana López',    email: 'ana.lopez@example.com',    phone: '600111222', newsletter: true },
    { id: 2, name: 'Marco Rossi',  email: 'marco.rossi@example.com',  phone: '600333444', newsletter: false },
    { id: 3, name: 'Lucía Martín', email: 'lucia.martin@example.com', phone: '600555666', newsletter: true },
  ],

  reservations: [
    { id: 1, name: 'Ana López',   phone: '600111222', date: '2026-11-20', time: '21:00', guests: 4, status: 'confirmed', notes: 'One guest is allergic to nuts.' },
    { id: 2, name: 'Marco Rossi', phone: '600333444', date: '2026-11-21', time: '14:00', guests: 2, status: 'confirmed', notes: '' },
    { id: 3, name: 'Pedro Gil',   phone: '600777888', date: '2026-11-02', time: '20:30', guests: 6, status: 'no-show',   notes: '' },
  ],

  orders: [
    { id: 1, name: 'Lucía Martín', phone: '600555666', type: 'delivery', address: 'Calle de Pirineos 20, 3ºB, Madrid', total: 28.30, status: 'delivered' },
    { id: 2, name: 'Marco Rossi',  phone: '600333444', type: 'takeaway', address: '',                                  total: 17.40, status: 'ready' },
  ],

  reviews: [
    { id: 1, author: 'Ana L.',   rating: 5, comment: 'The best butter chicken in Madrid. Lovely family.',      published: true },
    { id: 2, author: 'Marco R.', rating: 4, comment: 'Great naan and quick takeaway. A bit noisy on Fridays.', published: true },
    { id: 3, author: 'Guest',    rating: 2, comment: 'Waited too long for our table.',                         published: false },
  ],
};
```

The existing rows have no `tableId` or `userId` (leave them NULL), and the two orders have no `order_items` yet.

## Constraints

- One table per resource above. Integer primary key `id`.
- Every rule above becomes a constraint: `NOT NULL` for required fields, `UNIQUE` where it says unique,
  `CHECK` for closed lists and ranges (e.g. `CHECK (status IN (...))`, `CHECK (price BETWEEN 0.5 AND 50)`).
  Booleans are `INTEGER CHECK (x IN (0, 1))`.
- A foreign key for every relationship above, with exactly the ON DELETE we chose.
- Every value goes through a `?` placeholder. No value is ever concatenated into an SQL string,
  including the search text (`LIKE ?` with `'%' + text + '%'` passed as the parameter).
- The dish filter and `/stats` run in SQL (`WHERE`, `LIKE ?`, `GROUP BY`, `COUNT`, `AVG`), not in JavaScript.
- Models convert between the database and the API: snake_case columns ↔ camelCase fields, `0/1` ↔ `false/true`.
- `findById` returns `null` when nothing is found; `update` returns `null` if the id does not exist;
  `remove` returns `true`/`false`.
- Method names per model: `findAll(filters)`, `findById(id)`, `create(fields)`, `update(id, fields)`, `remove(id)`,
  plus `stats()` in the dishes model and `findByEmail(email)` in the users model.
- `seed.sql`: the current demo data, copied exactly from "Current demo data" above (29 dishes, 5 drinks,
  1 set menu, 13 tables M1–M13, 3 customers, 3 reservations, 2 orders, 3 reviews) plus enough rows for the filters and `/stats` to be meaningful, and
  4 demo users with bcrypt hashes: three `staff` (Hugo, Pablo, Álvaro, the team) and one `customer`.
  I will give you the hashes; leave a placeholder.
- `package.json` scripts: `db:migrate` and `db:reset`, loading `.env` with `node --env-file=.env`.

## What NOT to do

- No tables or columns that are not described above (no `created_at`, `updated_at`, `deleted_at`, slugs…).
- No ORM, no MongoDB, no other database library than `better-sqlite3`.
- No secrets or file paths written in the code: the file name comes from `process.env.DATABASE_FILE`.
- Do not change the controllers, validators or routes yet; only give me the new files.

## Output format

1. The files, each in its own code block with its path as the title, in this order:
   `migrations/001_init.sql`, `migrations/002_users.sql`, `seed.sql`, `src/db/connection.js`, `src/db/migrate.js`,
   `src/models/index.js`, `src/models/dishesModel.js`, `src/models/usersModel.js`, then one model per other resource.
2. After the files: one sentence per table explaining it, and one sentence per model method.
3. A list of any assumption you had to make that is not in this prompt.
