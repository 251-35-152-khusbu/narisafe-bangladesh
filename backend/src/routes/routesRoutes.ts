import { Router } from 'express';
import { compareRoutesHandler } from '../controllers/routesController.js';

const router = Router();

router.post('/routes/compare', compareRoutesHandler);

export default router;
