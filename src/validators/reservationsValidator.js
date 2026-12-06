// Validator for reservations. Checks every field of the body and collects ALL the problems at once.
// Returns { valid, errors: [{ field, message }], value } (value = only the allowed fields).
// It checks the format only: whether the restaurant is open or a table is free is not checked here.
import { cleanPhone, isRealDate, isTime } from './common.js';

export const RESERVATION_STATUSES = ['confirmed', 'seated', 'cancelled', 'no-show'];

export function validateReservation(body) {
  const b = body ?? {};
  const errors = [];

  // name: text, 3 to 50 characters (the person who books)
  if (typeof b.name !== 'string' || b.name.trim().length < 3 || b.name.trim().length > 50) {
    errors.push({ field: 'name', message: 'Name is required and must have 3 to 50 characters.' });
  }

  // phone: 9 digits
  const phone = cleanPhone(b.phone);
  if (!phone) {
    errors.push({ field: 'phone', message: 'Phone must have 9 digits.' });
  }

  // date: YYYY-MM-DD, a day that exists
  if (!isRealDate(b.date)) {
    errors.push({ field: 'date', message: 'Date must be a real date written as YYYY-MM-DD.' });
  }

  // time: HH:MM, 24 h
  if (!isTime(b.time)) {
    errors.push({ field: 'time', message: 'Time must be written as HH:MM (24 h).' });
  }

  // guests: whole number from 1 to 12
  if (!Number.isInteger(b.guests) || b.guests < 1 || b.guests > 12) {
    errors.push({ field: 'guests', message: 'Guests must be a whole number from 1 to 12.' });
  }

  // status: one of the fixed list
  if (!RESERVATION_STATUSES.includes(b.status)) {
    errors.push({ field: 'status', message: `Status must be one of: ${RESERVATION_STATUSES.join(', ')}.` });
  }

  // notes: optional; missing -> '', otherwise text of at most 500 characters
  let notes = '';
  if (b.notes !== undefined && b.notes !== null) {
    if (typeof b.notes !== 'string' || b.notes.trim().length > 500) {
      errors.push({ field: 'notes', message: 'Notes must be text of at most 500 characters.' });
    } else {
      notes = b.notes.trim();
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, value: null };
  }

  const value = {
    name: b.name.trim(),
    phone,
    date: b.date,
    time: b.time,
    guests: b.guests,
    status: b.status,
    notes,
  };
  return { valid: true, errors: [], value };
}

// ---------- PATCH /api/reservations/:id ----------
// Changes only the fields that are sent. Each one is checked with the same rule as above.
//   anyone logged in: date, time, guests, notes, and status but only to 'cancelled'
//   staff also:       any status, tableId (a table id, or null to unassign it)
// name, phone, userId, id or any other field -> 400, so a typo is never silently ignored
// and the owner of a booking can never be changed from the body.
// Returns { valid, errors, value } with value = only the fields to update.
const PATCH_FIELDS = ['date', 'time', 'guests', 'notes', 'status', 'tableId'];

export function validateReservationPatch(body, role) {
  const errors = [];
  const value = {};
  const isStaff = role === 'staff';

  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: [{ field: 'body', message: 'The body must be a JSON object.' }], value: null };
  }

  for (const key of Object.keys(body)) {
    if (!PATCH_FIELDS.includes(key)) {
      errors.push({ field: key, message: `"${key}" cannot be changed here. Allowed: ${PATCH_FIELDS.join(', ')}.` });
    }
  }
  if (!PATCH_FIELDS.some(key => key in body)) {
    errors.push({ field: 'body', message: `Send at least one of: ${PATCH_FIELDS.join(', ')}.` });
  }

  if ('date' in body) {
    if (!isRealDate(body.date)) errors.push({ field: 'date', message: 'Date must be a real date written as YYYY-MM-DD.' });
    else value.date = body.date;
  }

  if ('time' in body) {
    if (!isTime(body.time)) errors.push({ field: 'time', message: 'Time must be written as HH:MM (24 h).' });
    else value.time = body.time;
  }

  if ('guests' in body) {
    if (!Number.isInteger(body.guests) || body.guests < 1 || body.guests > 12) {
      errors.push({ field: 'guests', message: 'Guests must be a whole number from 1 to 12.' });
    } else value.guests = body.guests;
  }

  // notes: null or '' empties them, as in validateReservation
  if ('notes' in body) {
    if (body.notes === null) value.notes = '';
    else if (typeof body.notes !== 'string' || body.notes.trim().length > 500) {
      errors.push({ field: 'notes', message: 'Notes must be text of at most 500 characters.' });
    } else value.notes = body.notes.trim();
  }

  if ('status' in body) {
    if (!RESERVATION_STATUSES.includes(body.status)) {
      errors.push({ field: 'status', message: `Status must be one of: ${RESERVATION_STATUSES.join(', ')}.` });
    } else if (!isStaff && body.status !== 'cancelled') {
      errors.push({ field: 'status', message: 'You can only change the status to cancelled.' });
    } else value.status = body.status;
  }

  if ('tableId' in body) {
    if (!isStaff) {
      errors.push({ field: 'tableId', message: 'Only staff can assign a table.' });
    } else if (body.tableId !== null && (!Number.isInteger(body.tableId) || body.tableId < 1)) {
      errors.push({ field: 'tableId', message: 'tableId must be the id of a table (a whole number from 1), or null.' });
    } else value.tableId = body.tableId;
  }

  if (errors.length > 0) return { valid: false, errors, value: null };
  return { valid: true, errors: [], value };
}
