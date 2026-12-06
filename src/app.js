// PAALHU Express app: middleware, API routes and the React app. server.js starts it.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import logger from './middleware/logger.js';
import errorHandler from './middleware/errorHandler.js';
import chatRoutes from './routes/chat.js';
import authRoutes from './routes/auth.js';
import categoriesRoutes from './routes/categories.js';
import optionsRoutes from './routes/options.js';
import dishesRoutes from './routes/dishes.js';
import drinksRoutes from './routes/drinks.js';
import setMenusRoutes from './routes/setMenus.js';
import tablesRoutes from './routes/tables.js';
import customersRoutes from './routes/customers.js';
import reservationsRoutes from './routes/reservations.js';
import ordersRoutes from './routes/orders.js';
import reviewsRoutes from './routes/reviews.js';

// Repo root. ES modules have no __dirname, so it is worked out from this file's URL.
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const app = express();
app.disable('x-powered-by');

app.use(logger);
app.use(express.json({ limit: '16kb' }));

// ---------- API ----------
// Health check: answers as long as the server is up (for hosting / monitoring).
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/chat', chatRoutes);
// Sign-up, login and the current user. Which routes need a token is decided in each route file.
app.use('/api/auth', authRoutes);
// One router per resource, each under /api/<resource>.
app.use('/api/categories', categoriesRoutes);
// The fixed lists for the forms' <select>s (statuses, types, services).
app.use('/api/options', optionsRoutes);
app.use('/api/dishes', dishesRoutes);
app.use('/api/drinks', drinksRoutes);
app.use('/api/setMenus', setMenusRoutes);
app.use('/api/tables', tablesRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/reservations', reservationsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/reviews', reviewsRoutes);

// Any other /api path: a JSON 404, so the React app below never answers an API call with a page.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// ---------- website: the React app ----------
// The site is the React app in client/, built into client/dist with `npm run build`.
// Only that folder is served. Everything else (src/, .claude/ with customer data, node_modules/,
// package*.json, .env) is never reachable.
const CLIENT_DIST = path.join(ROOT, 'client', 'dist');
const INDEX_HTML = path.join(CLIENT_DIST, 'index.html');

app.use(express.static(CLIENT_DIST));
// React Router decides which page to show from the URL (/menu, /staff/dishes...). Those URLs are not
// files, so every other GET gets index.html and the app shows the right page (or its own "Page not found").
app.get('/{*path}', (req, res) => {
  if (!existsSync(INDEX_HTML)) {
    return res.status(503).type('text').send('The website is not built yet. Run "npm run build", then reload.');
  }
  res.sendFile(INDEX_HTML);
});
// Nothing above matched (e.g. a POST to a page URL): a JSON 404.
app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});
// Registered last, after every route.
app.use(errorHandler);

export default app;