import { Router } from 'express';
import {
  adminAuditLogsHandler,
  adminCheckInsHandler,
  adminCreateLocationHandler,
  adminCreateNewsHandler,
  adminCreateStatHandler,
  adminDeleteNetworkHandler,
  adminListIncidentsHandler,
  adminListNewsHandler,
  adminListUsersHandler,
  adminOverviewHandler,
  adminReviewNewsHandler,
  adminUpdateUserRoleHandler,
  adminVerifyIncidentHandler,
} from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use('/admin', requireAuth, requireRole('admin'));

router.get('/admin/overview', adminOverviewHandler);
router.get('/admin/incidents', adminListIncidentsHandler);
router.patch('/admin/incidents/:id/verify', adminVerifyIncidentHandler);
router.get('/admin/news', adminListNewsHandler);
router.post('/admin/news', adminCreateNewsHandler);
router.patch('/admin/news/:id/review', adminReviewNewsHandler);
router.post('/admin/statistics', adminCreateStatHandler);
router.delete('/admin/network/:id', adminDeleteNetworkHandler);
router.post('/admin/locations', adminCreateLocationHandler);
router.get('/admin/users', adminListUsersHandler);
router.patch('/admin/users/:id/role', adminUpdateUserRoleHandler);
router.get('/admin/audit-logs', adminAuditLogsHandler);
router.get('/admin/checkins', adminCheckInsHandler);

export default router;
