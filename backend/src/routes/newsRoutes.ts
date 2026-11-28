import { Router } from 'express';
import { listNewsHandler } from '../controllers/newsController.js';

const router = Router();

router.get('/news', listNewsHandler);

export default router;
