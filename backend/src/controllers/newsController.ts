import { Request, Response } from 'express';
import { listNewsArticles } from '../services/newsService.js';
import { NewsVerificationStatus } from '../models/types.js';

const VALID_STATUSES = new Set<NewsVerificationStatus>([
  'unverified',
  'reviewed',
  'linked_to_incident',
  'dismissed',
]);

export function listNewsHandler(req: Request, res: Response) {
  const statusRaw = typeof req.query.status === 'string' && req.query.status ? req.query.status : undefined;
  if (statusRaw && !VALID_STATUSES.has(statusRaw as NewsVerificationStatus)) {
    res.status(400).json({ success: false, error: 'Invalid news verification status filter' });
    return;
  }

  const data = listNewsArticles({
    q: typeof req.query.q === 'string' ? req.query.q : undefined,
    district: typeof req.query.district === 'string' ? req.query.district : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    status: statusRaw as NewsVerificationStatus | undefined,
  });

  res.json({
    success: true,
    data,
  });
}
