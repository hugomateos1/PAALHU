// Categories routes: path -> controller. Mounted on /api/categories in app.js.
import express from 'express';
import * as controller from '../controllers/categoriesController.js';

const router = express.Router();

router.get('/', controller.listCategories);

export default router;
