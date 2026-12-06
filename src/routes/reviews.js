// Reviews routes: path -> controller. Mounted on /api/reviews in app.js.
// Anyone reads the published reviews (staff see all, decided in the controller); writing is staff only.
import express from 'express';
import * as controller from '../controllers/reviewsController.js';
import { optionalAuth, staffOnly } from '../middleware/auth.js';

const router = express.Router();

router.get('/', optionalAuth, controller.listReviews);
router.get('/:id', optionalAuth, controller.getReview);
router.post('/', staffOnly, controller.createReview);
router.put('/:id', staffOnly, controller.replaceReview);
router.delete('/:id', staffOnly, controller.deleteReview);

export default router;
