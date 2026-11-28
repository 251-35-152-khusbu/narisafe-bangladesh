import { Request, Response } from 'express';
import { createIncidentSchema } from '../validators/incidentValidator.js';
import {
  listPublicVerifiedIncidents,
  submitCommunityIncident,
} from '../services/incidentService.js';

export function createIncidentHandler(req: Request, res: Response) {
  const parsed = createIncidentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid incident report data.',
      issues: parsed.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      })),
    });
    return;
  }

  const result = submitCommunityIncident(parsed.data, req.user?.sub ?? null);
  if ('error' in result) {
    res.status(400).json({ success: false, error: result.error });
    return;
  }

  res.status(201).json({
    success: true,
    data: result.confirmation,
  });
}

export function listPublicIncidentsHandler(_req: Request, res: Response) {
  const items = listPublicVerifiedIncidents();
  res.json({
    success: true,
    count: items.length,
    data: items,
  });
}
