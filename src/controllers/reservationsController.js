// Reservations controller: one function per endpoint. Same pattern as dishesController.js.
// Who may do what (the routes already checked "logged in" / "staff"):
//   staff     every booking, any status
//   customer  only the bookings whose userId is their own id (from the token, never from the body),
//             and changes (PATCH / DELETE) only while the booking is still 'confirmed'
//   anyone    can create a booking, always as 'confirmed'; with a valid token it is linked to that user
import { reservationsModel } from '../models/index.js';
import { validateReservation, validateReservationPatch } from '../validators/reservationsValidator.js';
import { isForeignKeyError, conflict } from '../db/errors.js';

const notFound = { error: 'Reservation not found.' };
const notYours = { error: 'You can only see and change your own bookings.' };
const notChangeable = conflict('status', 'This booking can no longer be changed online. Please call the restaurant.');

const isStaff = user => user?.role === 'staff';
const canAccess = (user, reservation) => isStaff(user) || reservation.userId === user.id;

// Loads the booking in :id and checks that req.user may use it: 404, then 403.
// With forChange, a customer may only touch a 'confirmed' booking: 409 otherwise.
// Answers the error itself and returns null, or returns the booking.
function findOwnReservation(req, res, { forChange = false } = {}) {
  const reservation = reservationsModel.findById(Number(req.params.id));
  if (!reservation) {
    res.status(404).json(notFound);
    return null;
  }
  if (!canAccess(req.user, reservation)) {
    res.status(403).json(notYours);
    return null;
  }
  if (forChange && !isStaff(req.user) && reservation.status !== 'confirmed') {
    res.status(409).json(notChangeable);
    return null;
  }
  return reservation;
}

// GET /api/reservations -> 200: staff every reservation, customer only their own (filtered in SQL)
export function listReservations(req, res) {
  res.json(isStaff(req.user) ? reservationsModel.findAll() : reservationsModel.findByUserId(req.user.id));
}

// GET /api/reservations/:id -> 200, 403 (a customer, someone else's booking), or 404
export function getReservation(req, res) {
  const reservation = findOwnReservation(req, res);
  if (reservation) res.json(reservation);
}

// POST /api/reservations -> 201 + Location, or 400 with every error
// Only staff choose the status; for everyone else it is always 'confirmed' (a status in the body
// is ignored and a missing one is not an error). The validator drops any userId in the body:
// the owner is the logged-in user (optionalAuth) or nobody.
export function createReservation(req, res) {
  const body = isStaff(req.user) ? req.body : { ...req.body, status: 'confirmed' };
  const result = validateReservation(body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  const reservation = reservationsModel.create({ ...result.value, userId: req.user?.id ?? null });
  res.status(201).location(`/api/reservations/${reservation.id}`).json(reservation);
}

// PUT /api/reservations/:id (staff) -> 200, 404 or 400
export function replaceReservation(req, res) {
  const id = Number(req.params.id);
  if (!reservationsModel.findById(id)) return res.status(404).json(notFound);

  const result = validateReservation(req.body);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  res.json(reservationsModel.update(id, result.value));
}

// PATCH /api/reservations/:id -> 200 with the booking, or 404, 403, 409, 400 (checked in that order,
// so a customer learns nothing about someone else's booking from the 400s)
export function patchReservation(req, res) {
  const reservation = findOwnReservation(req, res, { forChange: true });
  if (!reservation) return;

  const result = validateReservationPatch(req.body, req.user.role);
  if (!result.valid) return res.status(400).json({ errors: result.errors });

  try {
    res.json(reservationsModel.update(reservation.id, result.value));
  } catch (err) {
    // tableId of a table that does not exist
    if (isForeignKeyError(err)) {
      return res.status(400).json({ errors: [{ field: 'tableId', message: 'There is no table with this id.' }] });
    }
    throw err;
  }
}

// DELETE /api/reservations/:id -> 204, or 404, 403 (someone else's booking), 409 (a customer, not 'confirmed')
export function deleteReservation(req, res) {
  const reservation = findOwnReservation(req, res, { forChange: true });
  if (!reservation) return;
  reservationsModel.remove(reservation.id);
  res.status(204).end();
}
