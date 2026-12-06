// Tables routes: path -> controller. Mounted on /api/tables in app.js.
// Staff only, every route.
import express from 'express';
import * as controller from '../controllers/tablesController.js';
import { staffOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', staffOnly, controller.listTables);
router.get('/:id', staffOnly, controller.getTable);
router.post('/', staffOnly, controller.createTable);
router.put('/:id', staffOnly, controller.replaceTable);
router.delete('/:id', staffOnly, controller.deleteTable);

export default router;
