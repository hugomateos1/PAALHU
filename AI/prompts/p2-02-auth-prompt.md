# Part B — prompt 2 (authentication)

Status: DRAFT. Review and edit it before sending. The version you send is the one quoted in full in the report.
Send it in a NEW conversation and save the transcript (`AI/evidence/E7-part-b-prompt2-transcript.txt`): that is the evidence for Part D.

---

## Role and context

You are a backend developer helping a student team. We have an Express 5 API (Node 24, ES modules) for PAALHU,
an Indian restaurant in Madrid, backed by SQLite through `better-sqlite3`. Part A is finished. Today **every route is
open**: anyone can delete the menu. We now add sign-up, login and protected routes with `bcrypt` (^6) and
`jsonwebtoken` (^9), both already installed. `JWT_SECRET` is in `.env` and the server starts with
`node --env-file=.env src/server.js`, so it is available as `process.env.JWT_SECRET`.

Current layout (only what matters here):

```
src/app.js                        mounts one router per resource under /api/<resource>
src/routes/<resource>.js          path -> controller (dishes, drinks, setMenus, categories, tables, customers, reservations, orders, reviews)
src/controllers/<resource>Controller.js   one function per endpoint
src/validators/<resource>Validator.js     return { valid, errors: [{ field, message }], value }
src/models/index.js               exports usersModel, reservationsModel, … (the only code that runs SQL)
src/db/errors.js                  isUniqueError(err), conflict(field, message) -> { errors: [{ field, message }] }
src/middleware/errorHandler.js    last middleware: errors with a .status of 400/401/404/409 -> that status + { error }
```

Request path: routes → (new) auth middleware → controllers → validators → models → database.

## Our real input

### users table (already exists, `migrations/002_users.sql`)

```sql
CREATE TABLE users (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL CHECK (length(name) BETWEEN 3 AND 50),
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(email) >= 1),
  password_hash TEXT NOT NULL CHECK (length(password_hash) = 60 AND password_hash GLOB '$2[aby]$[0-9][0-9]$*'),
  role          TEXT NOT NULL CHECK (role IN ('staff', 'customer'))
);
ALTER TABLE reservations ADD COLUMN user_id INTEGER REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE orders       ADD COLUMN user_id INTEGER REFERENCES users (id) ON DELETE SET NULL;
ALTER TABLE reviews      ADD COLUMN user_id INTEGER REFERENCES users (id) ON DELETE CASCADE;
```

The seed has 4 accounts hashed with bcrypt cost 10: three `staff` (the team) and one `customer`.

### usersModel (already exists)

`findAll()`, `findById(id)` → `{ id, name, email, role }` · `findByEmail(email)` → `{ id, name, email, passwordHash, role }`
(the only method that returns the hash) · `create({ name, email, passwordHash, role })` → `{ id, name, email, role }` ·
`update(id, fields)` · `remove(id)`.

### reservationsModel (already exists)

API shape `{ id, name, phone, date, time, guests, status, notes, tableId, userId }`.
`findAll()`, `findById(id)`, `create(fields)` (accepts `userId`), `update(id, fields)` (updates only the keys present,
so it already works for a partial change), `remove(id)`.

### Current reservation validator (the rules a PATCH must reuse)

| Field | Rule |
|---|---|
| name | text, 3–50 characters |
| phone | 9 digits (`cleanPhone` in `src/validators/common.js` strips spaces and a +34 prefix) |
| date | `YYYY-MM-DD`, a real day (`isRealDate`) |
| time | `HH:MM`, 24 h (`isTime`) |
| guests | integer 1–12 |
| status | one of `confirmed`, `seated`, `cancelled`, `no-show` |
| notes | optional, at most 500 characters, '' when empty |

### Who can do what (decided by the team)

| Who | Can do |
|---|---|
| anyone (no token) | read dishes (+ filters, `/stats`), drinks, set menus, categories; read **published** reviews only; create a booking (`POST /api/reservations`) |
| customer | the above + list, read, change (`PATCH`) and cancel (`DELETE`) **their own** bookings; a booking made while logged in is linked to them |
| staff | everything, on every resource |

Customer accounts are optional: booking and the menu keep working without logging in.

### Endpoints to add or change

| Method + path | Who | Answers |
|---|---|---|
| `POST /api/auth/signup` `{ name, email, password }` | anyone | 201 `{ token, user }` · 400 · 409 email taken |
| `POST /api/auth/login` `{ email, password }` | anyone | 200 `{ token, user }` · 400 · 401 wrong email or password |
| `GET /api/auth/me` | logged in | 200 `user` · 401 |
| `POST/PUT/DELETE` on dishes, drinks, setMenus, tables, customers, orders, reviews | staff | 401 no/bad token · 403 customer |
| `GET` on tables, customers, orders (list and by id) | staff | 401 · 403 |
| `GET /api/reviews` | anyone / staff | anyone: only `published = true` · staff: all |
| `POST /api/reservations` | anyone | 201; if a valid token is sent, `userId` = that user |
| `GET /api/reservations` | logged in | staff: all · customer: only their own |
| `GET /api/reservations/:id` | logged in | staff: any · customer: own, else 403 · 404 |
| `PATCH /api/reservations/:id` (NEW) | logged in | change only the fields sent: `date`, `time`, `guests`, `notes` and, for staff only, `status` and `tableId`; a customer may set `status` only to `cancelled` · 200 · 400 · 403 · 404 |
| `PUT /api/reservations/:id` | staff | as today |
| `DELETE /api/reservations/:id` | logged in | staff: any · customer: own, else 403 · 204 · 404 |

`user` in a response is always `{ id, name, email, role }`, never the hash.

## Constraints

- Token: JWT signed with `process.env.JWT_SECRET`, payload `{ sub: user.id, role }`, expires in `8h`, sent by the
  client in `Authorization: Bearer <token>`. No session store, no cookies.
- Passwords: `bcrypt.hash(password, 10)` and `bcrypt.compare`. Password rule: 8–72 characters (bcrypt ignores
  bytes after 72). Email: required, at most 100 characters, a basic `x@y.z` shape, trimmed and lower-cased.
- Sign-up **always** creates a `customer`. A `role` (or `id`, or `passwordHash`) in the body is ignored.
- Login: the same 401 message for an unknown email and a wrong password, so it does not reveal which emails exist.
- `src/middleware/auth.js` exports `requireAuth` (missing, malformed, expired or badly signed token → 401;
  otherwise `req.user = { id, role }`), `optionalAuth` (sets `req.user` if a valid token is sent, does nothing
  otherwise — an invalid token on an open route is ignored, not a 401) and `requireRole(role)` (→ 403).
  Use `requireAuth` before `requireRole`, so "not logged in" is always 401 and "logged in but not allowed" is 403.
- Before trusting the token's role, load the user with `usersModel.findById(sub)`: a deleted account → 401.
- The owner of a booking is `req.user.id` from the token, **never** a `userId` from the body, in POST and PATCH.
- Validation errors keep our shape: 400 `{ errors: [{ field, message }] }`; a taken email → 409 with the same shape
  (`conflict('email', …)`). 401 and 403 answer `{ error: '…' }`. Add 403 to the known statuses in `errorHandler.js`.
- New validators follow our pattern: return `{ valid, errors, value }`, collect **all** errors at once.
  `validateReservationPatch(body, role)`: at least one allowed field, each checked with the same rule as above,
  unknown fields → 400.
- Routes stay thin: the middleware goes in the route files (`router.post('/', requireAuth, requireRole('staff'), controller.createDish)`).
- Keep `GET /api/health` and `/api/chat/*` as they are.

## What NOT to do

- No `passport`, `express-session`, `cookie-parser`, refresh tokens, password reset, email verification or new tables/columns.
- No secret, token or password written in the code or the logs; never return or log `passwordHash`.
- Do not change the response shape of any existing endpoint for staff (the Postman collection must keep passing once it sends a staff token).
- Do not touch `public/`, the models other than what is strictly needed, the migrations or the seed.

## Output format

1. **Before any code**, answer these four questions in 2–4 sentences each, and say whether you agree with the
   choice we already made above (and why, if not):
   1. JWT in the `Authorization` header or a session cookie, for a React app plus Postman?
   2. Where should the React app keep the token (memory, `localStorage`, cookie) and what is the risk of each?
   3. What is bcrypt's cost factor and is 10 right for us?
   4. When is it 401 and when is it 403?
2. The files, each in its own code block with its path as the title, in this order:
   `src/middleware/auth.js`, `src/validators/authValidator.js`, `src/controllers/authController.js`,
   `src/routes/auth.js`, the changes to `src/app.js` and `src/middleware/errorHandler.js`, then
   `src/validators/reservationsValidator.js`, `src/controllers/reservationsController.js`,
   `src/routes/reservations.js`, `src/controllers/reviewsController.js`, and every other route file you changed.
3. A table: every endpoint × (no token / customer / staff) → expected status. We will test it in Postman.
4. A list of any assumption you had to make that is not in this prompt.
