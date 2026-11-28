import { Request, Response } from 'express';
import { compareRoutesSchema, compareSafetyRoutes } from '../services/routesService.js';

export function compareRoutesHandler(req: Request, res: Response) {
  const parsed = compareRoutesSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid route comparison input.',
    });
    return;
  }

  const result = compareSafetyRoutes(parsed.data);
  if ('error' in result) {
    res.status(400).json({ success: false, error: result.error });
    return;
  }

  res.json({
    success: true,
    data: result.comparison,
  });
}
