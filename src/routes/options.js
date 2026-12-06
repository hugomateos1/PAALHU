// Options routes: path -> controller. Mounted on /api/options in app.js. Open to everyone (read only).
import express from 'express';
import * as controller from '../controllers/optionsController.js';

const router = express.Router();

router.get('/', controller.listOptions);

export default router;
