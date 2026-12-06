// Drinks controller: one function per endpoint. Same pattern as dishesController.js.
import { drinksModel } from '../models/index.js';
import { validateDrink, validateDrinkQuery } from '../validators/drinksValidator.js';

// GET /api/drinks -> 200 with the drinks that match the filters (every drink if there are none)
//   ?search=    part of the name, upper or lower case doesn't matter
// 400 with every error if a filter is invalid. Used by the menu page, so drinks are filtered
// on the server like dishes: a WHERE ... LIKE ? in drinksModel.findAll.
export function listDrinks(req, res) {
  const result = validateDrinkQuery(req.query);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  res.json(drinksModel.findAll(result.value));
}

// GET /api/drinks/:id -> 200, or 404
export function getDrink(req, res) {
  const drink = drinksModel.findById(Number(req.params.id));
  if (!drink) return res.status(404).json({ error: 'Drink not found.' });
  res.json(drink);
}

// POST /api/drinks -> 201 + Location, or 400 with every error
export function createDrink(req, res) {
  const result = validateDrink(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  const drink = drinksModel.create(result.value);
  res.status(201).location(`/api/drinks/${drink.id}`).json(drink);
}

// PUT /api/drinks/:id -> 200, 404 or 400
export function replaceDrink(req, res) {
  const id = Number(req.params.id);
  if (!drinksModel.findById(id)) return res.status(404).json({ error: 'Drink not found.' });

  const result = validateDrink(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  res.json(drinksModel.update(id, result.value));
}

// DELETE /api/drinks/:id -> 204, or 404
export function deleteDrink(req, res) {
  const deleted = drinksModel.remove(Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: 'Drink not found.' });
  res.status(204).end();
}
