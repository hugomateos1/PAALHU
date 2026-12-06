// Drinks routes: path -> controller. Mounted on /api/drinks in app.js.
// Reading the menu is open; changing it is staff only.
import express from 'express';
import * as controller from '../controllers/drinksController.js';
import { staffOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', controller.listDrinks);
router.get('/:id', controller.getDrink);
router.post('/', staffOnly, controller.createDrink);
router.put('/:id', staffOnly, controller.replaceDrink);
router.delete('/:id', staffOnly, controller.deleteDrink);

export default router;
