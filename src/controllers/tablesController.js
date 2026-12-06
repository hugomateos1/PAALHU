// Tables controller: one function per endpoint. Same pattern as dishesController.js.
import { tablesModel } from '../models/index.js';
import { validateTable } from '../validators/tablesValidator.js';
import { isUniqueError, conflict } from '../db/errors.js';

// The code column is UNIQUE: a second M7 is refused by the database and answered with 409.
const duplicateCode = code => conflict('code', `There is already a table with code ${code}.`);

// GET /api/tables -> 200 with every table
export function listTables(req, res) {
  res.json(tablesModel.findAll());
}

// GET /api/tables/:id -> 200, or 404
export function getTable(req, res) {
  const table = tablesModel.findById(Number(req.params.id));
  if (!table) return res.status(404).json({ error: 'Table not found.' });
  res.json(table);
}

// POST /api/tables -> 201 + Location, 400 with every error, 409 if the code is taken
export function createTable(req, res) {
  const result = validateTable(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  try {
    const table = tablesModel.create(result.value);
    res.status(201).location(`/api/tables/${table.id}`).json(table);
  } catch (err) {
    if (isUniqueError(err)) return res.status(409).json(duplicateCode(result.value.code));
    throw err;
  }
}

// PUT /api/tables/:id -> 200, 404, 400, or 409 if the code belongs to another table
export function replaceTable(req, res) {
  const id = Number(req.params.id);
  if (!tablesModel.findById(id)) return res.status(404).json({ error: 'Table not found.' });

  const result = validateTable(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  try {
    res.json(tablesModel.update(id, result.value));
  } catch (err) {
    if (isUniqueError(err)) return res.status(409).json(duplicateCode(result.value.code));
    throw err;
  }
}

// DELETE /api/tables/:id -> 204, or 404
export function deleteTable(req, res) {
  const deleted = tablesModel.remove(Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: 'Table not found.' });
  res.status(204).end();
}
