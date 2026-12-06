// Reservations routes: path -> controller. Mounted on /api/reservations in app.js.
// Booking stays open to everyone; reading and changing need a login (ownership is checked in the controller).
import express from 'express';
import * as controller from '../controllers/reservationsController.js';
import { requireAuth, optionalAuth, staffOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, controller.listReservations);
router.get('/:id', requireAuth, controller.getReservation);
router.post('/', optionalAuth, controller.createReservation);
router.put('/:id', staffOnly, controller.replaceReservation);
router.patch('/:id', requireAuth, controller.patchReservation);
router.delete('/:id', requireAuth, controller.deleteReservation);

export default router;
