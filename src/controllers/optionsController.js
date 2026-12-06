// Options controller: the fixed lists the forms need for their <select>s, so the React app never copies them.
// The lists come from the validators, so a <select> can only offer values the API accepts.
// The dish categories are a table of their own: GET /api/categories.
import { DRINK_TYPES } from '../validators/drinksValidator.js';
import { SERVICES } from '../validators/setMenusValidator.js';
import { RESERVATION_STATUSES } from '../validators/reservationsValidator.js';
import { ORDER_TYPES, ORDER_STATUSES } from '../validators/ordersValidator.js';

// GET /api/options -> 200 { drinkTypes, services, reservationStatuses, orderTypes, orderStatuses }
export function listOptions(req, res) {
  res.json({
    drinkTypes: DRINK_TYPES,
    services: SERVICES,
    reservationStatuses: RESERVATION_STATUSES,
    orderTypes: ORDER_TYPES,
    orderStatuses: ORDER_STATUSES,
  });
}
