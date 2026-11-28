import { Router } from 'express';
import { getMapLocationHandler, getSafetyMapHandler } from '../controllers/mapController.js';

const router = Router();

router.get('/map', getSafetyMapHandler);
router.get('/map/locations/:id', getMapLocationHandler);

export default router;
