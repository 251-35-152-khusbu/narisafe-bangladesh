import { Router } from 'express';
import {
  loginHandler,
  logoutHandler,
  meHandler,
  registerHandler,
} from '../controllers/authController.js';
import { authRateLimiter, requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/auth/register', authRateLimiter, registerHandler);
router.post('/auth/login', authRateLimiter, loginHandler);
router.post('/auth/logout', logoutHandler);
router.get('/auth/me', requireAuth, meHandler);

export default router;
