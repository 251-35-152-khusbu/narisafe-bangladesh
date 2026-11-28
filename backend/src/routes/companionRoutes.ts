import { Router } from 'express';
import {
  createCheckInHandler,
  getCompanionSummaryHandler,
} from '../controllers/companionController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/companion/summary', getCompanionSummaryHandler);
router.post('/companion/checkin', optionalAuth, createCheckInHandler);

export default router;
