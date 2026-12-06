// Customers routes: path -> controller. Mounted on /api/customers in app.js.
// Staff only, every route.
import express from 'express';
import * as controller from '../controllers/customersController.js';
import { staffOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', staffOnly, controller.listCustomers);
router.get('/:id', staffOnly, controller.getCustomer);
router.post('/', staffOnly, controller.createCustomer);
router.put('/:id', staffOnly, controller.replaceCustomer);
router.delete('/:id', staffOnly, controller.deleteCustomer);

export default router;
