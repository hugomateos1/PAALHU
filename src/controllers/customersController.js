// Customers controller: one function per endpoint. Same pattern as dishesController.js.
import { customersModel } from '../models/index.js';
import { validateCustomer } from '../validators/customersValidator.js';
import { isUniqueError, conflict } from '../db/errors.js';

// The email column is UNIQUE (upper/lower case ignored): a repeated email is answered with 409.
const duplicateEmail = conflict('email', 'There is already a customer with this email.');

// GET /api/customers -> 200 with every customer
export function listCustomers(req, res) {
  res.json(customersModel.findAll());
}

// GET /api/customers/:id -> 200, or 404
export function getCustomer(req, res) {
  const customer = customersModel.findById(Number(req.params.id));
  if (!customer) return res.status(404).json({ error: 'Customer not found.' });
  res.json(customer);
}

// POST /api/customers -> 201 + Location, 400 with every error, 409 if the email is taken
export function createCustomer(req, res) {
  const result = validateCustomer(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  try {
    const customer = customersModel.create(result.value);
    res.status(201).location(`/api/customers/${customer.id}`).json(customer);
  } catch (err) {
    if (isUniqueError(err)) return res.status(409).json(duplicateEmail);
    throw err;
  }
}

// PUT /api/customers/:id -> 200, 404, 400, or 409 if the email belongs to another customer
export function replaceCustomer(req, res) {
  const id = Number(req.params.id);
  if (!customersModel.findById(id)) return res.status(404).json({ error: 'Customer not found.' });

  const result = validateCustomer(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  try {
    res.json(customersModel.update(id, result.value));
  } catch (err) {
    if (isUniqueError(err)) return res.status(409).json(duplicateEmail);
    throw err;
  }
}

// DELETE /api/customers/:id -> 204, or 404
export function deleteCustomer(req, res) {
  const deleted = customersModel.remove(Number(req.params.id));
  if (!deleted) return res.status(404).json({ error: 'Customer not found.' });
  res.status(204).end();
}