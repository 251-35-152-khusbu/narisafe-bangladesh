import { Request, Response } from 'express';
import { getEmergencySupportDirectory } from '../services/emergencyService.js';

export function getEmergencyHandler(req: Request, res: Response) {
  const lat = typeof req.query.lat === 'string' && req.query.lat ? Number(req.query.lat) : undefined;
  const lng = typeof req.query.lng === 'string' && req.query.lng ? Number(req.query.lng) : undefined;

  const data = getEmergencySupportDirectory({
    district: typeof req.query.district === 'string' ? req.query.district : undefined,
    lat: lat !== undefined && !Number.isNaN(lat) ? lat : undefined,
    lng: lng !== undefined && !Number.isNaN(lng) ? lng : undefined,
  });

  res.json({
    success: true,
    data,
  });
}
