import express from 'express';
import {
  getModerationQueue,
  approveProperty,
  rejectProperty,
  toggleVerification,
  toggleFeatured,
  importDataset,
  getAuditLogs,
  getUsers
} from '../controllers/adminController.js';
import { getAdminReports, resolveAdminReport } from '../controllers/reportController.js';
import { authenticateUser, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticateUser, requireRole('admin'));

router.get('/properties', getModerationQueue);
router.patch('/properties/:id/approve', approveProperty);
router.patch('/properties/:id/reject', rejectProperty);
router.patch('/properties/:id/verify', toggleVerification);
router.patch('/properties/:id/feature', toggleFeatured);
router.post('/import', importDataset);
router.get('/audit', getAuditLogs);
router.get('/users', getUsers);
router.get('/reports', getAdminReports);
router.patch('/reports/:id', resolveAdminReport);

export default router;
