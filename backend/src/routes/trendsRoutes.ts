import { Router } from 'express';
import { getSafetyTrendsHandler } from '../controllers/trendsController.js';

const router = Router();

router.get('/trends', getSafetyTrendsHandler);

export default router;
