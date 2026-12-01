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
| E5 | | Part A prompt 1 sent (full text) | | [EVIDENCE] |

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
| 1 | Prompt 1 (full text above) | | | |
| 2 | | | | |

**What we learned from the feedback.** [TEAM, at the end]

### 3.2 Authentication (Part B)

**Questions to explore with the AI** (the brief lists them; ask, then record answer + choice):
1. JWT in the `Authorization` header or a session cookie — for a React app + Postman?
2. Where does the React app keep the token (memory, `localStorage`, cookie) and what are the risks of each?
3. bcrypt: what is the cost factor and which value should we use?
4. When is it 401 and when is it 403?

**Initial AI recommendation (E3):** JWT in the `Authorization` header (simple with React and Postman, no session
store). To be explored properly in its own conversation. [EVIDENCE]

**Roles (E4).** Staff accounts = the three of us (seeded). Customers only view the menu and book/order, and we
did not see how a customer account fits. The AI proposed making customer accounts **optional**:
booking and the menu keep working without login; sign-up always creates a `customer` (the role is never read
from the request body); a signed-in customer can see their own bookings, change the time (the PATCH we asked
for) or cancel them, and gets 403 on anyone else's. The team accepted this structure (2026-12-01): it satisfies the
brief's sign-up requirement without forcing customers to create an account, and gives the PATCH a real use.

**Rules:**
| Who | Can do |
|---|---|
| anyone | read the menu, drinks, set menu, published reviews; create a booking |
| customer | + see / change (PATCH) / cancel their own bookings |
| staff | everything; no token → 401, customer on a staff route → 403 |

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
| Database schema | | |
| Models | | |
| Auth | | |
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

**One error the AI introduced that we caught.** [To fill: candidates will appear during Part A]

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
