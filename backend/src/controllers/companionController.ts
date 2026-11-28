import { Request, Response } from 'express';
import {
  checkInSchema,
  createSafetyCheckIn,
  getCompanionSummary,
} from '../services/companionService.js';

export function getCompanionSummaryHandler(req: Request, res: Response) {
  const latRaw = typeof req.query.lat === 'string' && req.query.lat ? Number(req.query.lat) : undefined;
  const lngRaw = typeof req.query.lng === 'string' && req.query.lng ? Number(req.query.lng) : undefined;

  if ((latRaw !== undefined && Number.isNaN(latRaw)) || (lngRaw !== undefined && Number.isNaN(lngRaw))) {
    res.status(400).json({ success: false, error: 'Invalid latitude or longitude.' });
    return;
  }

  const statusRaw =
    req.query.userStatus === 'might_be_in_danger' ||
    req.query.userStatus === 'in_danger' ||
    req.query.userStatus === 'safe_checkin'
      ? req.query.userStatus
      : undefined;

  const data = getCompanionSummary({
    lat: latRaw,
    lng: lngRaw,
    locationId: typeof req.query.locationId === 'string' ? req.query.locationId : undefined,
    userStatus: statusRaw,
  });

  res.json({ success: true, data });
}

export function createCheckInHandler(req: Request, res: Response) {
  const parsed = checkInSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid check-in request.',
    });
    return;
  }

  const result = createSafetyCheckIn(parsed.data, req.user?.sub ?? null);
  res.status(201).json({
    success: true,
    data: result,
  });
}
