// Dishes controller: one function per endpoint. Each one reads the request, validates it,
// asks the model and answers with the right status code. It never runs SQL itself.
import { dishesModel } from '../models/index.js';
import { validateDish, validateDishQuery } from '../validators/dishesValidator.js';
import { isForeignKeyError, conflict } from '../db/errors.js';

// GET /api/dishes -> 200 with the dishes that match the filters (every dish if there are none)
//   ?search=     part of the name, upper or lower case doesn't matter
//   ?category=   one of CATEGORIES
//   ?spiceLevel= 0 to 5, only dishes of that level
//   ?vegetarian= true | false
//   ?available=  true | false
// Filters combine: ?search=naan&vegetarian=true. 400 with every error if a filter is invalid.
// The filtering is a WHERE in SQL (dishesModel.findAll), so only matching rows leave the database.
export function listDishes(req, res) {
  const result = validateDishQuery(req.query);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  res.json(dishesModel.findAll(result.value));
}

// GET /api/dishes/stats -> 200 { total, vegetarian, available, averagePrice, byCategory }
// Calculated by SQL (COUNT, SUM, AVG, GROUP BY) on every request, never stored.
// byCategory has every category, also those with 0 dishes. averagePrice has 2 decimals (0 if there are no dishes).
export function getDishStats(req, res) {
  res.json(dishesModel.stats());
}

// GET /api/dishes/:id -> 200 with the dish, 404 if there is none
// An id that isn't a number (e.g. "abc") becomes NaN, finds nothing and answers 404.
export function getDish(req, res) {
  const dish = dishesModel.findById(Number(req.params.id));
  if (!dish) return res.status(404).json({ error: 'Dish not found.' });
  res.json(dish);
}

// POST /api/dishes -> 201 + Location with the new dish, 400 with every error
export function createDish(req, res) {
  const result = validateDish(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  const dish = dishesModel.create(result.value);
  res.status(201).location(`/api/dishes/${dish.id}`).json(dish);
}

// PUT /api/dishes/:id -> 200 with the replaced dish, 404 if there is none, 400 with every error
export function replaceDish(req, res) {
  const id = Number(req.params.id);
  if (!dishesModel.findById(id)) return res.status(404).json({ error: 'Dish not found.' });

  const result = validateDish(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  res.json(dishesModel.update(id, result.value));
}

// DELETE /api/dishes/:id -> 204 with no body, 404 if there is none,
// 409 if the dish is inside an order (order_items.dish_id is ON DELETE RESTRICT): mark it unavailable instead.
export function deleteDish(req, res) {
  try {
    const deleted = dishesModel.remove(Number(req.params.id));
    if (!deleted) return res.status(404).json({ error: 'Dish not found.' });
    res.status(204).end();
  } catch (err) {
    if (isForeignKeyError(err)) {
      return res.status(409).json(conflict('id', 'This dish is part of an order and cannot be deleted. Mark it as not available instead.'));
    }
    throw err;
  }
}
