import { Router } from 'express';
import {
  getNetworkCoverageHandler,
  submitNetworkMeasurementHandler,
} from '../controllers/networkController.js';

const router = Router();

router.get('/network', getNetworkCoverageHandler);
router.post('/network/measurements', submitNetworkMeasurementHandler);

export default router;
