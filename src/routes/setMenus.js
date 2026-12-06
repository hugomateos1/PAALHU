// Set menus routes: path -> controller. Mounted on /api/setMenus in app.js.
// Reading the menu is open; changing it is staff only.
import express from 'express';
import * as controller from '../controllers/setMenusController.js';
import { staffOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', controller.listSetMenus);
router.get('/:id', controller.getSetMenu);
router.post('/', staffOnly, controller.createSetMenu);
router.put('/:id', staffOnly, controller.replaceSetMenu);
router.delete('/:id', staffOnly, controller.deleteSetMenu);

export default router;
