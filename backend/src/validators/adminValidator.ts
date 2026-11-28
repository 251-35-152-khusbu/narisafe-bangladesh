import { z } from 'zod';

export const verifyIncidentSchema = z.object({
  status: z.enum(['verified', 'rejected', 'duplicate']),
  duplicateOfId: z.string().trim().optional().nullable(),
  reviewNotes: z.string().trim().max(500).optional().default(''),
});

export const reviewNewsSchema = z.object({
  verificationStatus: z.enum(['reviewed', 'linked_to_incident', 'dismissed']),
  linkIncidentId: z.string().trim().optional().nullable(),
  reviewNotes: z.string().trim().max(500).optional().default(''),
});

export const createNewsCandidateSchema = z.object({
  headline: z.string().trim().min(8).max(300),
  sourceName: z.string().trim().min(2).max(120),
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reportedLocation: z.string().trim().min(2).max(160),
  district: z.string().trim().min(2).max(80),
  categorySlug: z.string().trim().min(2),
  articleUrl: z.string().url(),
  summary: z.string().trim().min(10).max(800),
  isDemonstration: z.boolean().optional().default(true),
});

export const createCrimeStatSchema = z.object({
  district: z.string().trim().min(2).max(80),
  categorySlug: z.string().trim().min(2),
  year: z.number().int().min(2015).max(2100),
  month: z.number().int().min(1).max(12),
  reportedIncidents: z.number().int().min(0),
  victimsCount: z.number().int().min(0),
  arrestsCount: z.number().int().min(0),
  pendingCases: z.number().int().min(0),
  convictionsCount: z.number().int().min(0),
  dataSource: z.string().trim().min(3).max(180),
  sourcePublishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  geographicCoverage: z.string().trim().min(3).max(120),
  isDemonstration: z.boolean().optional().default(true),
});

export const createLocationSchema = z.object({
  division: z.string().trim().min(2).max(80),
  district: z.string().trim().min(2).max(80),
  upazila: z.string().trim().min(2).max(100),
  areaName: z.string().trim().min(2).max(120),
  latitude: z.number().min(20.5).max(26.7),
  longitude: z.number().min(88.0).max(92.7),
  populationDensity: z.enum(['urban', 'semi-urban', 'rural']).default('urban'),
  dataSource: z.string().trim().min(3).max(160).default('Administrator Added Reference'),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['user', 'admin']),
  isActive: z.boolean().optional(),
});
