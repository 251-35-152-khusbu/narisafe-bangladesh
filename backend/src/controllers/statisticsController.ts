import { Request, Response } from 'express';
import { getCrimeStatistics } from '../services/statisticsService.js';

export function getCrimeStatisticsHandler(req: Request, res: Response) {
  const yearRaw = typeof req.query.year === 'string' && req.query.year ? Number(req.query.year) : undefined;
  const monthRaw = typeof req.query.month === 'string' && req.query.month ? Number(req.query.month) : undefined;

  if (yearRaw !== undefined && Number.isNaN(yearRaw)) {
    res.status(400).json({ success: false, error: 'Invalid year filter' });
    return;
  }
  if (monthRaw !== undefined && (Number.isNaN(monthRaw) || monthRaw < 1 || monthRaw > 12)) {
    res.status(400).json({ success: false, error: 'Invalid month filter (1-12)' });
    return;
  }

  const data = getCrimeStatistics({
    district: typeof req.query.district === 'string' ? req.query.district : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    year: yearRaw,
    month: monthRaw,
  });

  res.json({
    success: true,
    data,
  });
}
