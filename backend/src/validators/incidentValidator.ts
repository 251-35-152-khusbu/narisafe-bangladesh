import { z } from 'zod';

export const createIncidentSchema = z.object({
  categorySlug: z.string().trim().min(1, 'Incident category is required.'),
  locationId: z.string().trim().optional().nullable(),
  district: z.string().trim().min(2, 'District is required.').max(80),
  approximateArea: z
    .string()
    .trim()
    .min(3, 'Please provide an approximate area or landmark (at least 3 characters).')
    .max(160, 'Approximate location must be 160 characters or fewer.'),
  incidentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Incident date must be in YYYY-MM-DD format.')
    .refine((val) => val <= new Date().toISOString().slice(0, 10), {
      message: 'Incident date cannot be in the future.',
    }),
  timeOfDay: z
    .enum(['morning', 'afternoon', 'evening', 'night', 'unspecified'])
    .optional()
    .default('unspecified'),
  description: z
    .string()
    .trim()
    .min(15, 'Please provide a brief description (at least 15 characters).')
    .max(1000, 'Description must be 1000 characters or fewer.'),
  supportingContext: z
    .string()
    .trim()
    .max(500, 'Supporting information must be 500 characters or fewer.')
    .optional()
    .default(''),
  consentGiven: z.literal(true, {
    errorMap: () => ({ message: 'You must confirm consent before submitting a report.' }),
  }),
});

export type CreateIncidentInput = z.infer<typeof createIncidentSchema>;
