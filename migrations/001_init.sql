-- 001_init.sql: every resource table of PAALHU.
-- Columns are snake_case; the models turn them into camelCase for the API.
-- Booleans are INTEGER 0/1. Every validator rule is repeated here as a constraint,
-- so the database refuses bad data even if some code forgets to validate.
-- The user_id columns are added in 002_users.sql, together with the users table.

-- Lookup table for the dish category <select>.
CREATE TABLE categories (
  id   INTEGER PRIMARY KEY,
  name TEXT    NOT NULL UNIQUE CHECK (length(name) BETWEEN 1 AND 30)
);

-- Main resource: the dishes on the menu.
CREATE TABLE dishes (
  id          INTEGER PRIMARY KEY,
  name        TEXT    NOT NULL CHECK (length(name) BETWEEN 2 AND 60),
  category_id INTEGER NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  price       REAL    NOT NULL CHECK (price BETWEEN 0.5 AND 50),
  spice_level INTEGER NOT NULL CHECK (spice_level BETWEEN 0 AND 5),
  vegetarian  INTEGER NOT NULL CHECK (vegetarian IN (0, 1)),
  available   INTEGER NOT NULL CHECK (available IN (0, 1))
);

CREATE TABLE drinks (
  id        INTEGER PRIMARY KEY,
  name      TEXT    NOT NULL CHECK (length(name) BETWEEN 2 AND 60),
  type      TEXT    NOT NULL CHECK (type IN ('lassi', 'tea', 'soft-drink', 'beer', 'water')),
  price     REAL    NOT NULL CHECK (price BETWEEN 0.5 AND 20),
  alcoholic INTEGER NOT NULL CHECK (alcoholic IN (0, 1))
);

CREATE TABLE set_menus (
  id            INTEGER PRIMARY KEY,
  name          TEXT    NOT NULL CHECK (length(name) BETWEEN 2 AND 60),
  price         REAL    NOT NULL CHECK (price BETWEEN 5 AND 60),
  service       TEXT    NOT NULL CHECK (service IN ('lunch', 'dinner')),
  weekdays_only INTEGER NOT NULL CHECK (weekdays_only IN (0, 1)),
  active        INTEGER NOT NULL CHECK (active IN (0, 1))
);

-- code: "M" and a number without leading zero (M1, M7, M13), like /^M[1-9]\d*$/ in the validator.
CREATE TABLE tables (
  id       INTEGER PRIMARY KEY,
  code     TEXT    NOT NULL UNIQUE CHECK (code GLOB 'M[1-9]*' AND substr(code, 2) NOT GLOB '*[^0-9]*'),
  seats    INTEGER NOT NULL CHECK (seats BETWEEN 1 AND 10),
  joinable INTEGER NOT NULL CHECK (joinable IN (0, 1)),
  active   INTEGER NOT NULL CHECK (active IN (0, 1))
);

CREATE TABLE customers (
  id         INTEGER PRIMARY KEY,
  name       TEXT    NOT NULL CHECK (length(name) BETWEEN 3 AND 50),
  email      TEXT    NOT NULL UNIQUE COLLATE NOCASE CHECK (length(email) BETWEEN 1 AND 100),
  phone      TEXT    NOT NULL CHECK (length(phone) = 9 AND phone NOT GLOB '*[^0-9]*'),
  newsletter INTEGER NOT NULL CHECK (newsletter IN (0, 1))
);

-- date(date) IS date refuses days that do not exist (2026-02-30).
-- time: HH:MM from 00:00 to 23:59.
CREATE TABLE reservations (
  id       INTEGER PRIMARY KEY,
  name     TEXT    NOT NULL CHECK (length(name) BETWEEN 3 AND 50),
  phone    TEXT    NOT NULL CHECK (length(phone) = 9 AND phone NOT GLOB '*[^0-9]*'),
  date     TEXT    NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' AND date(date) IS date),
  time     TEXT    NOT NULL CHECK (time GLOB '[0-2][0-9]:[0-5][0-9]' AND time <= '23:59'),
  guests   INTEGER NOT NULL CHECK (guests BETWEEN 1 AND 12),
  status   TEXT    NOT NULL CHECK (status IN ('confirmed', 'seated', 'cancelled', 'no-show')),
  notes    TEXT    NOT NULL DEFAULT '' CHECK (length(notes) <= 500),
  table_id INTEGER REFERENCES tables (id) ON DELETE SET NULL
);

-- address: required for delivery, '' for takeaway.
CREATE TABLE orders (
  id      INTEGER PRIMARY KEY,
  name    TEXT    NOT NULL CHECK (length(name) BETWEEN 3 AND 50),
  phone   TEXT    NOT NULL CHECK (length(phone) = 9 AND phone NOT GLOB '*[^0-9]*'),
  type    TEXT    NOT NULL CHECK (type IN ('takeaway', 'delivery')),
  address TEXT    NOT NULL DEFAULT '' CHECK (length(address) <= 200),
  total   REAL    NOT NULL CHECK (total BETWEEN 0.5 AND 500),
  status  TEXT    NOT NULL CHECK (status IN ('received', 'confirmed', 'ready', 'delivered', 'cancelled')),
  CHECK ((type = 'delivery' AND address <> '') OR (type = 'takeaway' AND address = ''))
);

-- The dishes inside an order. unit_price is the dish price on the day it was ordered.
CREATE TABLE order_items (
  id         INTEGER PRIMARY KEY,
  order_id   INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  dish_id    INTEGER NOT NULL REFERENCES dishes (id) ON DELETE RESTRICT,
  quantity   INTEGER NOT NULL CHECK (quantity >= 1),
  unit_price REAL    NOT NULL CHECK (unit_price BETWEEN 0.5 AND 50)
);

CREATE TABLE reviews (
  id        INTEGER PRIMARY KEY,
  author    TEXT    NOT NULL CHECK (length(author) BETWEEN 2 AND 50),
  rating    INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment   TEXT    NOT NULL CHECK (length(comment) BETWEEN 5 AND 500),
  published INTEGER NOT NULL CHECK (published IN (0, 1))
);
