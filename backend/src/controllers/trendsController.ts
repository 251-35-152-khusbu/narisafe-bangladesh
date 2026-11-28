import { Request, Response } from 'express';
import { computeAreaSafetyTrends } from '../services/trendsService.js';

export function getSafetyTrendsHandler(req: Request, res: Response) {
  const data = computeAreaSafetyTrends({
    division: typeof req.query.division === 'string' ? req.query.division : undefined,
    district: typeof req.query.district === 'string' ? req.query.district : undefined,
  });

  res.json({
    success: true,
    data,
  });
}
