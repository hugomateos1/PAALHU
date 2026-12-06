// Auth routes: path -> controller. Mounted on /api/auth in app.js.
import express from 'express';
import * as controller from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/signup', controller.signup);
router.post('/login', controller.login);
router.get('/me', requireAuth, controller.me);

export default router;
