// Categories controller: the dish categories, read from the categories table.
// Only reading for now: the pages fill the category <select> from here instead of copying the list.
import { categoriesModel } from '../models/index.js';

// GET /api/categories -> 200 [{ id, name }], in menu order
export function listCategories(req, res) {
  res.json(categoriesModel.findAll());
}
