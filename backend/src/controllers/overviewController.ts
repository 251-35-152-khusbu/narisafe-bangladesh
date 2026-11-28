import { Request, Response } from 'express';
import { getHomeOverview, listCategories, searchLocations } from '../services/overviewService.js';

export function getOverviewHandler(_req: Request, res: Response) {
  const data = getHomeOverview();
  res.json({ success: true, data });
}

export function searchLocationsHandler(req: Request, res: Response) {
  const q = typeof req.query.q === 'string' ? req.query.q : undefined;
  const division = typeof req.query.division === 'string' ? req.query.division : undefined;
  const district = typeof req.query.district === 'string' ? req.query.district : undefined;

  const locations = searchLocations({ q, division, district });
  res.json({
    success: true,
    count: locations.length,
    data: locations,
  });
}

export function listCategoriesHandler(_req: Request, res: Response) {
  const categories = listCategories();
  res.json({
    success: true,
    data: categories,
  });
}
