import { Request, Response } from 'express';
import {
  createConsentedNetworkMeasurement,
  getNetworkCoverage,
} from '../services/networkService.js';
import { submitNetworkMeasurementSchema } from '../validators/networkValidator.js';

export function getNetworkCoverageHandler(req: Request, res: Response) {
  const data = getNetworkCoverage({
    district: typeof req.query.district === 'string' ? req.query.district : undefined,
    operator: typeof req.query.operator === 'string' ? req.query.operator : undefined,
  });
  res.json({ success: true, data });
}

export function submitNetworkMeasurementHandler(req: Request, res: Response) {
  const parsed = submitNetworkMeasurementSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid network measurement payload.',
    });
    return;
  }

  const result = createConsentedNetworkMeasurement(parsed.data);
  if ('error' in result) {
    res.status(400).json({ success: false, error: result.error });
    return;
  }

  res.status(201).json({
    success: true,
    data: result.record,
  });
}
