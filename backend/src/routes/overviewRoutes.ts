import { Router } from 'express';
import {
  getOverviewHandler,
  listCategoriesHandler,
  searchLocationsHandler,
} from '../controllers/overviewController.js';

const router = Router();

router.get('/overview', getOverviewHandler);
router.get('/locations/search', searchLocationsHandler);
router.get('/categories', listCategoriesHandler);

export default router;
