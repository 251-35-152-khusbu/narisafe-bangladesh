import { Router } from 'express';
import {
  createIncidentHandler,
  listPublicIncidentsHandler,
} from '../controllers/incidentController.js';
import { optionalAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/incidents/public', listPublicIncidentsHandler);
router.post('/incidents', optionalAuth, createIncidentHandler);

export default router;
