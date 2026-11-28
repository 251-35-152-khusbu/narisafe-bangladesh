import { Router } from 'express';
import { getCrimeStatisticsHandler } from '../controllers/statisticsController.js';

const router = Router();

router.get('/statistics', getCrimeStatisticsHandler);

export default router;
