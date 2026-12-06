// Reviews controller: one function per endpoint. Same pattern as dishesController.js.
// Staff see every review; everyone else (no token or a customer) only the published ones.
import { reviewsModel } from '../models/index.js';
import { validateReview } from '../validators/reviewsValidator.js';

const isStaff = req => req.user?.role === 'staff';
const notFound = { error: 'Review not found.' };

// GET /api/reviews -> 200: staff every review, anyone else only published = true
export function listReviews(req, res) {
  const all = reviewsModel.findAll();
  res.json(isStaff(req) ? all : all.filter(review => review.published));
}

// GET /api/reviews/:id -> 200, or 404 (also for an unpublished review if you are not staff,
// so its existence is not revealed)
export function getReview(req, res) {
  const review = reviewsModel.findById(Number(req.params.id));
  if (!review || (!review.published && !isStaff(req))) return res.status(404).json(notFound);
  res.json(review);
}

// POST /api/reviews (staff) -> 201 + Location, or 400 with every error
export function createReview(req, res) {
  const result = validateReview(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  const review = reviewsModel.create(result.value);
  res.status(201).location(`/api/reviews/${review.id}`).json(review);
}

// PUT /api/reviews/:id (staff) -> 200, 404 or 400
export function replaceReview(req, res) {
  const id = Number(req.params.id);
  if (!reviewsModel.findById(id)) return res.status(404).json(notFound);

  const result = validateReview(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  res.json(reviewsModel.update(id, result.value));
}

// DELETE /api/reviews/:id (staff) -> 204, or 404
export function deleteReview(req, res) {
  const deleted = reviewsModel.remove(Number(req.params.id));
  if (!deleted) return res.status(404).json(notFound);
  res.status(204).end();
}
