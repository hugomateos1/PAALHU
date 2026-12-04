-- 002_users.sql: user accounts, and the links from bookings, orders and reviews to them.
-- password_hash is a bcrypt hash ("$2b$10$" + 53 characters = 60), never the password itself.
CREATE TABLE users (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL CHECK (length(name) BETWEEN 3 AND 50),
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(email) >= 1),
  password_hash TEXT NOT NULL CHECK (length(password_hash) = 60 AND password_hash GLOB '$2[aby]$[0-9][0-9]$*'),
  role          TEXT NOT NULL CHECK (role IN ('staff', 'customer'))
);

-- SQLite can add a column with a foreign key if its default is NULL,
-- so the existing rows simply get user_id = NULL ("booked without an account").
ALTER TABLE reservations ADD COLUMN user_id INTEGER REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE orders       ADD COLUMN user_id INTEGER REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE reviews      ADD COLUMN user_id INTEGER REFERENCES users (id) ON DELETE CASCADE;
