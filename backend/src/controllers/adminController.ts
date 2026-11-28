import { Request, Response } from 'express';
import {
  createCrimeStatAsAdmin,
  createLocationAsAdmin,
  createNewsCandidateAsAdmin,
  deleteNetworkMeasurementAsAdmin,
  getAdminDashboardOverview,
  listAllIncidentsForAdmin,
  listAllNewsForAdmin,
  listAuditAndVerificationLogs,
  listUsersForAdmin,
  reviewNewsAsAdmin,
  updateUserRoleAsAdmin,
  verifyIncidentAsAdmin,
} from '../services/adminService.js';
import { listSafetyCheckInsForAdmin } from '../services/companionService.js';
import {
  createCrimeStatSchema,
  createLocationSchema,
  createNewsCandidateSchema,
  reviewNewsSchema,
  updateUserRoleSchema,
  verifyIncidentSchema,
} from '../validators/adminValidator.js';

export function adminOverviewHandler(_req: Request, res: Response) {
  res.json({ success: true, data: getAdminDashboardOverview() });
}

export function adminListIncidentsHandler(_req: Request, res: Response) {
  res.json({ success: true, data: listAllIncidentsForAdmin() });
}

export function adminVerifyIncidentHandler(req: Request, res: Response) {
  const parsed = verifyIncidentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid verification request.',
    });
    return;
  }

  const result = verifyIncidentAsAdmin(String(req.params.id), req.user!.sub, parsed.data);
  if ('error' in result) {
    res.status(result.status ?? 400).json({ success: false, error: result.error });
    return;
  }
  res.json({ success: true, data: result.incident });
}

export function adminListNewsHandler(_req: Request, res: Response) {
  res.json({ success: true, data: listAllNewsForAdmin() });
}

export function adminCreateNewsHandler(req: Request, res: Response) {
  const parsed = createNewsCandidateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid news article payload.',
    });
    return;
  }

  const result = createNewsCandidateAsAdmin(req.user!.sub, parsed.data);
  if ('error' in result) {
    res.status(result.status ?? 400).json({ success: false, error: result.error });
    return;
  }
  res.status(201).json({ success: true, data: result.article });
}

export function adminReviewNewsHandler(req: Request, res: Response) {
  const parsed = reviewNewsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid news review request.',
    });
    return;
  }

  const result = reviewNewsAsAdmin(String(req.params.id), req.user!.sub, parsed.data);
  if ('error' in result) {
    res.status(result.status ?? 400).json({ success: false, error: result.error });
    return;
  }
  res.json({ success: true, data: result.article });
}

export function adminCreateStatHandler(req: Request, res: Response) {
  const parsed = createCrimeStatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid crime statistic payload.',
    });
    return;
  }

  const result = createCrimeStatAsAdmin(req.user!.sub, parsed.data);
  if ('error' in result) {
    res.status(result.status ?? 400).json({ success: false, error: result.error });
    return;
  }
  res.status(201).json({ success: true, data: result.stat });
}

export function adminDeleteNetworkHandler(req: Request, res: Response) {
  const result = deleteNetworkMeasurementAsAdmin(String(req.params.id), req.user!.sub);
  if ('error' in result) {
    res.status(result.status ?? 400).json({ success: false, error: result.error });
    return;
  }
  res.json({ success: true, data: result });
}

export function adminCreateLocationHandler(req: Request, res: Response) {
  const parsed = createLocationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid location payload.',
    });
    return;
  }

  const result = createLocationAsAdmin(req.user!.sub, parsed.data);
  res.status(201).json({ success: true, data: result.location });
}

export function adminListUsersHandler(_req: Request, res: Response) {
  res.json({ success: true, data: listUsersForAdmin() });
}

export function adminUpdateUserRoleHandler(req: Request, res: Response) {
  const parsed = updateUserRoleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid role update request.',
    });
    return;
  }

  const result = updateUserRoleAsAdmin(String(req.params.id), req.user!.sub, parsed.data);
  if ('error' in result) {
    res.status(result.status ?? 400).json({ success: false, error: result.error });
    return;
  }
  res.json({ success: true, data: result.user });
}

export function adminAuditLogsHandler(_req: Request, res: Response) {
  res.json({ success: true, data: listAuditAndVerificationLogs() });
}

export function adminCheckInsHandler(_req: Request, res: Response) {
  res.json({ success: true, data: listSafetyCheckInsForAdmin() });
}
