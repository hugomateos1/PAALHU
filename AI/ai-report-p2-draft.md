# AI report — Practice 2 (WORKING DRAFT)

> Working draft of `AI/ai-report-p2.docx`. It is filled in after every step, so the final report is a
> conversion plus editing, not a rewrite. Final: 5–6 pages, the four sections below, evidence for every claim.
> `AI/ai-report.docx` (Practice 1) stays unchanged.
>
> Markers: **[EVIDENCE]** = a screenshot or share link still to be added · **[TEAM]** = only you can write it.

**Authors:** Hugo Mateos, Pablo Cuenllas, Álvaro Morillo
**Application:** PAALHU, the website and API of an Indian restaurant in Madrid (menu, bookings, staff management)

---

## Evidence checklist (keep it up to date)

The brief asks for evidence for every claim: cropped screenshots or links to shared conversations.

| # | Date | What | Tool | Evidence saved? |
|---|---|---|---|---|
| E1 | 2026-11-19 | AI explains the Practice 1 architecture and the request flow (route → controller → validator → store) | Claude Code (VS Code) | [EVIDENCE] |
| E2 | 2026-11-19 | AI recommends PATCH for status changes and explains page navigation; finds the set menu price written in the HTML | Claude Code (VS Code) | [EVIDENCE] |
| E3 | 2026-12-01 | AI compares the repo with the Practice 2 brief (gap analysis) and proposes the relationships | Claude Code (VS Code) | request: `AI/evidence/E3-gap-analysis-request.png` · AI answer: [EVIDENCE] |
| E4 | 2026-12-01 | Team decisions: relationships accepted, chatbot left out, staff = the 3 of us, PATCH for booking time changes | Claude Code (VS Code) | `AI/evidence/E4-team-decisions.png` · AI reply (optional customer accounts): [EVIDENCE] |
| E5 | 2026-12-03 [TEAM: check date] | Part A prompt 1 sent (full text) and the AI's answer: files written and tested, list of assumptions | Claude Code | transcript: `AI/evidence/E5-part-a-prompt1-transcript.txt` · share link: [EVIDENCE] (not a claude.ai conversation, so no link: decide if the transcript is enough) |
| E6 | 2026-12-06 | Part A check: `db:reset` fails on the seed, invented dishes found, controllers switched to the models, 104 API checks + Postman 19/19 | Claude Code (VS Code) | [EVIDENCE] screenshots of: the CHECK failure, the seed-vs-menu comparison, the final test results |
| E7 | 2026-12-06 | Part B prompt 2 sent (full text) to a fresh agent with no context from our planning chat. Its answer: the 4 exploration questions, the code, a status table and 12 assumptions. Then iteration 2 in the same conversation (3 fixes) and its answer. | Claude Code (fresh agent) | transcript: `AI/evidence/E7-part-b-prompt2-transcript.txt` (both rounds, unedited) |
| E8 | 2026-12-06 | Part B check in our repo: the code copied from the agent's scratch copy, Postman collection extended, 38/38 requests and 69/69 assertions twice in a row, no 500 in the log | Claude Code (VS Code) + Postman CLI | [EVIDENCE] screenshot of the Postman CLI summary table |

How to capture: in Claude Code, screenshot the relevant part of the chat (crop it). For the Part A prompt, use a
new conversation that can be shared with a link (e.g. claude.ai) so the whole exchange is one piece of evidence.

---

## 1. Introduction

**The application.** PAALHU is the website of a family-run Indian restaurant in Madrid. In Practice 1 we built an
Express API with eight resources (dishes as the main resource, drinks, set menus, tables, customers, reservations,
orders, reviews), a filtered endpoint and `/stats` on dishes, and HTML pages for customers (menu, booking) and staff
(create, edit, delete). Practice 2 moves the data to SQLite, adds login and rebuilds the front end in React.

**AI tools used.**
- Claude Code (VS Code extension, model Claude Opus 5.5): reading and explaining our own code, gap analysis
  against the brief, implementation of the steps, review.
- [TEAM] any other tool (ChatGPT, Copilot, claude.ai…) and what for.

**How the team split the work.** [TEAM] who led which part (A, B, C, D), and who reviewed the AI output for each.

---

## 2. Problems to solve

Taken from the gap analysis we did with the AI before starting (E3):

**Persistence.**
- Our data lived in memory (`src/data/store.js`) and was lost on every restart.
- Our data had **no relationships**: a reservation stored a name and phone instead of pointing to a table or a
  user, and an order stored a total with no dishes. The brief asks for a foreign key for every relationship, so we
  first had to design them (see the decision table in 3.1).
- Filters and `/stats` ran in JavaScript (`Array.filter`) and had to move to SQL.
- Nine `<select>` lists (categories, spice levels, statuses, types, service) were written into the HTML; in
  Practice 2 every list must come from the API.
- [TEAM] what we did not know how to do: e.g. migrations, how `better-sqlite3` returns booleans, `ON DELETE`
  options.

**Authentication.**
- Anyone could `PUT` or `DELETE` any resource (including from Postman).
- We did not know how customers would fit: they only look at the menu and book or order (see 3.2).
- [TEAM] what we did not know: JWT vs session, where the token is kept, 401 vs 403.

**New hooks / React.**
- 11 HTML pages with hand-written DOM code (`createElement`, `replaceChildren`) had to become React components.
- Three staff pages were missing (customers, tables, reviews).
- [TEAM] what we did not know.

---

## 3. Implementation

### 3.0 Setup (2026-12-01)

- Installed `better-sqlite3`, `bcrypt` and `jsonwebtoken`. npm 11 warned that it had not run bcrypt's install
  script; we tested that both native libraries load before going on (they do: bcrypt 6 ships prebuilt binaries).
- `.gitignore` now ignores `*.db`, `*.db-journal`, `*.db-wal`, `*.db-shm`, before any database file exists.
- `npm start` uses `node --env-file=.env` as the brief asks; `.env.example` (fake values) is committed;
  the real `JWT_SECRET` is a random 96-character string generated locally and only in `.env`.

### 3.1 Persistence (Part A)

**Decisions taken before prompting** (AI proposal in E3, accepted by the team in E4):

| Foreign key | ON DELETE | Reason |
|---|---|---|
| dishes.category → categories (new lookup table) | RESTRICT | a category with dishes cannot be deleted; also feeds the category `<select>` |
| reservations.tableId → tables | SET NULL | removing a table must not erase bookings |
| reservations.userId, orders.userId → users | SET NULL | history stays if an account is deleted |
| order_items.orderId → orders | CASCADE | an order's lines go with it |
| order_items.dishId → dishes | RESTRICT | an ordered dish cannot be deleted |
| reviews.userId → users | CASCADE | an account's reviews go with it |

Also decided: `UNIQUE` on table code and customer email, which the Practice 1 validators did not check
(a duplicate will answer 409). Proposed by the AI, accepted by the team (2026-12-01).

**Prompt 1 (quoted in full in the final report).** Draft in `AI/prompts/p2-01-schema-prompt.md`. How it meets
the brief's five criteria:
- context and role: Express 5 + `better-sqlite3`, the folder layout;
- real input: our resource tables and endpoint matrix pasted from the README and validators, not described;
- constraints: one table per resource, the ON DELETE above, CHECK/NOT NULL/UNIQUE from the validators, `?`
  placeholders, `null` when not found, filters and `/stats` in SQL;
- what not to do: no invented columns (`created_at`…), no ORM, no MongoDB, no secrets in code;
- output format: file list in order, one sentence per table and per method, list of assumptions.

[TEAM] who wrote/edited the final version and what you changed from the draft.

**Iteration log** (one row per round; the brief asks for these four things each time):

| # | Prompt sent | What came back | What was wrong / missing, and how we found it (reading, db:reset, Postman, SQLite viewer) | What we told the AI next / changed by hand |
|---|---|---|---|---|
| 1 (2026-12-03, E5) | Prompt 1 (full text above) | The AI wrote and tested in a scratch copy: 2 migrations, `seed.sql`, connection, `migrate.js` with `db:migrate` / `db:reset`, 11 models (two more than asked: `categoriesModel`, `orderItemsModel`). It listed 9 assumptions. It corrected one of its own comments while testing: SQLite reports a blocked `ON DELETE RESTRICT` as `SQLITE_CONSTRAINT_TRIGGER`, not `..._FOREIGNKEY`. | **(a)** `npm run db:reset` in our folder stopped with `CHECK constraint failed`. Running the seed row by row showed it was `users`: the 4 password hashes were placeholders. The AI had done what the prompt said ("I will give you the hashes; leave a placeholder") and warned us; the missing step was ours. **(b)** Comparing `seed.sql` with `menu.html` (git history), 3 dishes (Lamb seekh kebab, Goan fish curry, Mango kulfi) and 2 drinks (Kingfisher beer, Mineral water) are not on PAALHU's menu. Our prompt asked for "enough rows for the filters and /stats to be meaningful" without saying where they had to come from, so the AI invented menu items (it listed them as assumption 5). **(c)** Checked and correct: every CHECK matches our validators; UNIQUE, RESTRICT, CASCADE and SET NULL behave as decided; every value uses `?`; the JSON shape is the same as Practice 1. | Next round (2) instead of a new prompt to the same chat. |
| 2 (2026-12-06, E6) | In Claude Code: "what is missing from Part A?", then each step approved by us before it ran (environment → check → controllers → docs) | **Environment:** `better-sqlite3` would not install on Node 26; we moved to Node 24 LTS with nvm-windows, and npm 11.21 still tried to compile a package that ships its binary, so we used `npm install --ignore-scripts`. **Seed:** the AI generated 4 demo passwords and their bcrypt hashes (cost 10) and removed the 5 invented items, as we asked. **Controllers:** the 8 controllers now call the models; filters and `/stats` run in SQL; `GET /api/categories`; 409 for a repeated table code / customer email and for deleting a dish that is in an order; `store.js` deleted. | Checked with the server running: 104 of 104 scripted API checks (CRUD of the 8 resources, 400, 404, filters, stats, 409, cascade); Postman collection 19 of 19 assertions on a fresh `db:reset`; data still there after a restart; no 500 in the log. | We decided: the AI generates the demo passwords; the seed must be exactly the website's menu (team decision, 2026-12-06). README updated. [TEAM] who reviewed the controller diff. |

**What we learned from the feedback.** [TEAM, at the end] Notes: both problems of round 1 came from our
prompt, not from the AI: a placeholder we asked for and forgot, and "enough rows" without saying the rows had
to be real. Next time: say where data must come from ("only dishes that are on menu.html") and run the result
in our own folder before accepting it (the AI's tests ran in a scratch copy, so our missing packages went unnoticed).

### 3.2 Authentication (Part B)

**Initial AI recommendation (E3):** JWT in the `Authorization` header (simple with React and Postman, no session
store). [EVIDENCE]

**Exploration (E7).** Prompt 2 asked the AI to answer the brief's four questions before writing any code, and to
say whether it agreed with the choice we had already written into the prompt:

| Question | What the AI answered | Our choice |
|---|---|---|
| JWT in the `Authorization` header or a session cookie? | Header. It works the same in a browser and Postman and needs no session store. There is no CSRF, because the browser never attaches it on its own. A cookie session would need `express-session`, a store, CSRF protection and CORS credentials. The cost: a JWT cannot be revoked before it expires. Short tokens (8 h) and loading the user on every request limit that. Agreed with our choice. | JWT in the header, 8 h (kept) |
| Where does React keep the token? | Memory: safest against XSS, but lost on every reload. `localStorage`: survives reloads, but any XSS (a bad npm package, raw HTML) can read it. An `HttpOnly` cookie: safe from JavaScript, but brings back CSRF. For a student project, `localStorage` with an 8 h token is acceptable if we never render raw HTML. | **Open: decide in Part C** [TEAM] |
| bcrypt cost factor? | The cost is log2 of the rounds: each +1 doubles the time to hash and to guess. 10 ≈ 50–100 ms on a laptop, the library default, reasonable for a small site. 12 is the usual advice for new systems if the server can take ~250 ms per login. Old hashes keep working if the cost is raised later. | 10 (kept; also matches the seed hashes) |
| 401 or 403? | 401 = "I don't know who you are" (no, broken or expired token, deleted account, wrong password at login). 403 = "I know who you are and you may not do this" (customer on a staff route, someone else's booking). That is why `requireAuth` runs before `requireRole`. | As proposed |

Honest note for the report: the AI agreed with every choice we had already made (in E3/E4, with an AI earlier in
the project). This round confirmed the choices and gave the reasons and risks in our words; it did not change a
decision. [TEAM: decide whether to say so in these words]

**Prompt 2 (quoted in full in the final report).** File: `AI/prompts/p2-02-auth-prompt.md`. How it meets the
brief's five criteria:
- **Context and role:** Express 5 + SQLite after Part A; today every route is open; the folder layout and the
  request path, with where the new middleware goes.
- **Real input:** pasted, not described: the `users` table SQL, the methods of `usersModel` and
  `reservationsModel`, the rules of the reservation validator, our "who can do what" table, and a table of
  every endpoint with who may call it and its status codes.
- **Constraints:** JWT payload, lifetime and header; bcrypt cost 10; the password and email rules; sign-up is
  always a customer; the same 401 for an unknown email and a wrong password. Also: `requireAuth` before
  `requireRole`, the owner comes from the token and never from the body, our error shapes, and 403 added to
  `errorHandler`.
- **What not to do:** no passport, sessions, cookies, refresh tokens or new tables; no secrets in code or logs;
  no change to staff responses; do not touch `public/`, the migrations or the seed.
- **Output format:** first the four questions, then the files in order, then an endpoint × role status table
  (used to build the Postman tests), then the list of assumptions.

How it was sent: to a fresh agent in Claude Code, with no context from the conversation where we planned
Part B. It worked in a scratch copy of the repo with `AI/` and `docs/` removed, so it could not read our
plan or this draft. A one-paragraph technical note before the prompt said where to work and where Node is;
it is in the transcript. [TEAM] who reviewed the draft prompt and what you changed.

**Iteration log, Part B** (continues the numbering of 3.1):

| # | Prompt sent | What came back | What was wrong / missing, and how we found it | What we told the AI next / changed by hand |
|---|---|---|---|---|
| 3 (2026-12-06, E7) | Prompt 2 (full text above) | The four answers, then 4 new files (`middleware/auth.js`, `authValidator`, `authController`, `routes/auth.js`) and changes to 12. The agent tested in its copy: ~55 scripted requests plus token attacks (expired, wrong secret, `alg: none`, deleted user, forged role); Postman 19/19 with a staff token. **Added without being asked, and kept:** algorithm pinned to HS256; one `bcrypt.compare` against a dummy hash for unknown emails, so the timing does not reveal which emails exist; role read from the database, not the token; the 72 limit checked in bytes; a `staffOnly` helper. 12 assumptions listed. | Read the answer and compared the copy with our repo file by file: only the files it named had changed. **(a) A real gap:** `POST /api/reservations` still used the old validator, so anyone without an account had to send a `status`, and could send `seated` or `no-show`. The AI pointed this out itself (assumption 11) but did not fix it, because our prompt did not say what status a public booking gets. **(b)** A customer could still change or cancel a booking already `seated`, `no-show` or `cancelled` (assumption 9). **(c)** The customer's booking list was filtered in JavaScript (`findAll().filter`), against our Part A decision that filters run in SQL (assumption 8). **Accepted as proposed:** a customer sending a staff-only field gets 400, not 403; an unpublished review is a 404 for non-staff; a customer's DELETE really deletes the row. | Iteration 4, in the same conversation. |
| 4 (2026-12-06, E7) | "Thanks. We reviewed your answer and want three changes": (1) non-staff bookings are always `confirmed` and a `status` in the body is ignored; (2) a customer may PATCH/DELETE only while the booking is `confirmed`, else 409 with our error shape, checks in the order 404 → 403 → 409 → 400; (3) add `findByUserId` to the model and filter in SQL. Full text in E7. | Two files changed (`reservationsModel.js`, `reservationsController.js`), the earlier tests re-run plus the new cases, 4 new assumptions. One of them: once a customer cancels, the booking is final for them and only staff can reopen it. | Read both files: the three changes do what we asked and nothing else changed (compared with the copy again). We accepted the 4 assumptions, including the 409 message written by the AI. | Copied the 18 files into our repo (iteration 5). |
| 5 (2026-12-06, E8) | In Claude Code: copy the code into our repo and extend the Postman collection | The collection now has 4 folders and 38 requests: login and sign-up, the 9 Practice 1 requests with a staff token, 401/403/200 on protected routes, and the owner rule (create, list, 403, PATCH, 400, cancel, 409, staff reopen, delete). | Ran it with the Postman CLI on a fresh `db:reset`: 38/38 requests, 69/69 assertions. A second run without a reset gave the same result. No 500 in the server log. Known side effect: the staff pages in `public/` now get 401 when they write. Expected; Part C replaces them. | README: Authentication section, Postman section, design decisions. [TEAM] who read and can explain `auth.js` and the reservations controller. |

**What we learned.** [TEAM, at the end] Notes:
- Asking for "a list of any assumption you had to make" paid off again. The three problems of iteration 3 were
  all in that list: the AI saw them, but left the decision to us.
- The gap (a) was ours again. We wrote down who may *create* a booking, but not *with which status*, and the AI
  kept the old behaviour instead of inventing a rule. That is the opposite of Part A, where it invented menu items
  to fill a gap.
- Next time: for every field a client sends, say who may set it.

**Roles (E4).** Staff accounts = the three of us (seeded). Customers only view the menu and book/order, and we
did not see how a customer account fits. The AI proposed making customer accounts **optional**:
booking and the menu keep working without login; sign-up always creates a `customer` (the role is never read
from the request body); a signed-in customer can see their own bookings, change the time (the PATCH we asked
for) or cancel them, and gets 403 on anyone else's. The team accepted this structure (2026-12-01): it satisfies the
brief's sign-up requirement without forcing customers to create an account, and gives the PATCH a real use.

**Rules:**
| Who | Can do |
|---|---|
| anyone | read the menu, drinks, set menu, categories, published reviews; create a booking (always `confirmed`) |
| customer | + see / change (PATCH) / cancel / delete their own bookings, only while `confirmed` (else 409) |
| staff | everything; tables, customers and orders are staff only, also for reading; no token → 401, customer on a staff route → 403 |

### 3.3 New hooks (Part C)

[To do] Explore with the AI hooks beyond `useState`/`useEffect`/`useContext`. Candidates already identified:
- custom `useFetch` — would remove the repeated loading / error / empty code from every page;
- `useReducer` — for the create/edit form (fields + field errors + editing id).
Implement at least one and explain what it improved (before/after lines of code, fewer bugs…).

### 3.4 Table of AI use (required by the brief)

| Task | AI use and justification | Verification and contribution of the team |
|---|---|---|
| Understanding our own code | Explained the architecture and the request flow of Practice 1, to start Practice 2 with a shared picture | We checked the explanation against the code; corrected our own idea that a price change uses PATCH (it is PUT) |
| Gap analysis | Compared the repo with the brief and proposed relationships, roles and an order of work | We accepted the relationships, decided to leave the chatbot out, defined staff = 3 members, and added PATCH for booking time changes |
| Database schema | Wrote the migrations and seed from our prompt (our tables, rules and ON DELETE choices pasted in), so we did not have to translate 8 validators into SQL by hand | We checked every CHECK against the validators and tested each ON DELETE; we rejected the 5 invented menu items and had the seed match the website's menu |
| Models | Wrote one model per table with `?` placeholders and the snake_case ↔ camelCase mapping; later switched the 8 controllers to them and added 409 | We ran the API checks and the Postman collection on a fresh database; [TEAM] who read and can explain each model and controller |
| Auth: exploration | Answered the brief's four questions (JWT vs cookie, where React keeps the token, bcrypt cost, 401 vs 403) with reasons and risks, before any code | We had made the choices before (E3/E4); the AI confirmed them. The token storage in React is still open for Part C |
| Auth: code | Wrote sign-up, login, the auth middleware, the PATCH and the owner rule from prompt 2 (our endpoint × role table pasted in), and tested them in a scratch copy, including token attacks we had not thought of (`alg: none`, forged role) | We read the answer and its 12 assumptions and found 3 problems (public bookings could choose their status, closed bookings could be changed, a filter in JavaScript); the AI fixed them in iteration 4. We copied the code, extended Postman (38 requests) and ran it twice: 69/69 |
| New hook | | |
| Review | | |

---

## 4. Conclusions

Running notes (turn them into prose at the end):

**Where AI saved time.**
- Reading the whole codebase and explaining the request flow in one go (E1).
- The gap analysis: it found that our data had no relationships and that 9 `<select>` lists were hard-coded,
  before we started building (E3).

**Where it cost time.** [TEAM]

**One error the AI introduced that we caught.** Candidate from Part A: the seed added 3 dishes and 2 drinks that
PAALHU does not serve (Lamb seekh kebab, Goan fish curry, Mango kulfi, Kingfisher beer, Mineral water). We found it by
comparing `seed.sql` with the menu page and removed them. Honest framing: our prompt asked for extra rows, and the AI
did list them as an assumption; the error was filling a gap with invented content for a real restaurant instead of
asking. [TEAM: keep this one or wait for a better one in Part B/C]

Second candidate, from Part B: after Part B, a booking made without an account could still be created as
`seated` or `no-show`. Anyone could fill the restaurant's day with fake "seated" bookings. We found it by
reading the AI's assumptions and then tested the fix in Postman (a booking with `status: "seated"` is stored as
`confirmed`). Honest framing: the AI did not introduce it. It kept the Practice 1 behaviour and warned us. The
gap was in our prompt, which said who may create a booking but not with which status. It is a better example of
"reading the AI's assumptions catches real bugs" than of "the AI made an error".

**Where AI saved time (Part B).** One prompt gave working auth with tests, including attacks on the token we
would not have tried (`alg: none`, a forged role, a deleted user's token). The endpoint × role table it returned
became the Postman folders 3 and 4 almost line by line.

**What we would do differently.** [TEAM]

---

## Decision log (for the README "design decisions" and for section 3)

| Date | Decision | Proposed by | Why |
|---|---|---|---|
| 2026-12-01 | Chatbot left as it is (disabled, separate booking register) | Team | out of scope of Practice 2 |
| 2026-12-01 | Staff accounts = the 3 team members | Team | only we manage the restaurant data |
| 2026-12-01 | PATCH on reservations for changing date/time | AI (for statuses) + team (for time changes) | change one field without resending the whole booking |
| 2026-12-01 | Relationships and ON DELETE as in 3.1 | AI, accepted by team | brief requires FKs; our data had none |
| 2026-12-01 | Customer accounts optional (sign-up = customer; own bookings only) | AI proposal, accepted by team | brief requires sign-up; customers do not need an account to book |
| 2026-12-01 | UNIQUE on tables.code and customers.email (duplicate → 409) | AI proposal, accepted by team | two tables called M7 or two customers with one email make no sense |
| 2026-12-06 | Seed dishes and drinks = exactly the website's menu; the 5 invented items removed | Team | it is a real restaurant: demo data must not show dishes it does not serve |
| 2026-12-06 | Demo passwords generated by the AI, written in the README and in a seed comment | Team asked, AI did it | Part B needs accounts to log in with; they are demo-only |
| 2026-12-06 | A 409 uses the same body as a 400 (`{ errors: [{ field, message }] }`) | AI, accepted by team | the pages already show these errors under their field, no front-end change |
| 2026-12-06 | Deleting a dish that is in an order → 409 ("mark it as not available") | AI, following the RESTRICT decision | an order's history must keep its dishes |
| 2026-12-06 | Node 24 LTS (nvm-windows) instead of Node 26 | Team, after the AI found `better-sqlite3` would not install | every member should use the same LTS version |
| 2026-12-06 | JWT in `Authorization: Bearer`, HS256, 8 h; bcrypt cost 10; user loaded from the database on every request | AI (E3), confirmed in E7, accepted by team | works in React and Postman, no session store, no CSRF; a deleted account is out at once |
| 2026-12-06 | Same 401 (message and timing) for an unknown email and a wrong password | Team (prompt) + AI (the timing part) | do not reveal which emails have an account |
| 2026-12-06 | Reviews: anyone reads the published ones, staff write; an unpublished review is 404 for non-staff | Team (prompt) + AI (the 404) | reviews are moderated by the restaurant |
| 2026-12-06 | Orders, tables and customers: staff only, also for reading | Team (prompt) | personal data and internal resources |
| 2026-12-06 | A booking by a non-staff user is always `confirmed`; the owner always comes from the token | Team, after reading the AI's assumption 11 (iteration 4) | otherwise anyone could create "seated" bookings or book in someone else's name |
| 2026-12-06 | A customer changes or deletes a booking only while it is `confirmed` (else 409); cancelling is final for them | Team (iteration 4) + AI (the "final" consequence) | once the restaurant has seated it or marked a no-show, staff decide |
| 2026-12-06 | A staff-only field sent by a customer is 400, not 403 | AI (assumption 2), accepted by team | 403 is kept for "this booking is not yours" |
| open | Where the React app keeps the token (memory or `localStorage`) | AI listed the risks (E7) | [TEAM] decide in Part C |
