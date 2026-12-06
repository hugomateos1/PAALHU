// Orders routes: path -> controller. Mounted on /api/orders in app.js.
// Staff only, every route.
import express from 'express';
import * as controller from '../controllers/ordersController.js';
import { staffOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', staffOnly, controller.listOrders);
router.get('/:id', staffOnly, controller.getOrder);
router.post('/', staffOnly, controller.createOrder);
router.put('/:id', staffOnly, controller.replaceOrder);
router.delete('/:id', staffOnly, controller.deleteOrder);

export default router;
