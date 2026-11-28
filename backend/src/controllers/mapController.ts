import { Request, Response } from 'express';
import { getMapLocationById, getSafetyMapData } from '../services/mapService.js';

export function getSafetyMapHandler(req: Request, res: Response) {
  const data = getSafetyMapData({
    q: typeof req.query.q === 'string' ? req.query.q : undefined,
    division: typeof req.query.division === 'string' ? req.query.division : undefined,
    district: typeof req.query.district === 'string' ? req.query.district : undefined,
    upazila: typeof req.query.upazila === 'string' ? req.query.upazila : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    fromDate: typeof req.query.fromDate === 'string' ? req.query.fromDate : undefined,
    toDate: typeof req.query.toDate === 'string' ? req.query.toDate : undefined,
  });

  res.json({
    success: true,
    data,
  });
}

export function getMapLocationHandler(req: Request, res: Response) {
  const id = String(req.params.id);
  const location = getMapLocationById(id);
  if (!location) {
    res.status(404).json({
      success: false,
      error: 'Location not found',
    });
    return;
  }
  res.json({
    success: true,
    data: location,
  });
}
