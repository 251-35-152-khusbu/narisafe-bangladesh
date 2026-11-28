import { Router } from 'express';
import { getEmergencyHandler } from '../controllers/emergencyController.js';

const router = Router();

router.get('/emergency', getEmergencyHandler);

export default router;
