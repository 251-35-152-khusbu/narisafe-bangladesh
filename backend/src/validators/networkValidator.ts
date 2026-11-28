import { z } from 'zod';

export const submitNetworkMeasurementSchema = z.object({
  operatorCode: z.enum(['GP', 'ROBI', 'BL', 'TT']),
  locationId: z.string().trim().min(1, 'Location ID is required.'),
  has2g: z.boolean().default(true),
  has3g: z.boolean().default(true),
  has4g: z.boolean(),
  has5g: z.boolean().default(false),
  signalStrengthDbm: z.number().int().min(-140).max(-30),
  downloadMbps: z.number().min(0).max(2000),
  uploadMbps: z.number().min(0).max(1000),
  callQualityScore: z.number().min(0).max(5),
  availabilityPct: z.number().min(0).max(100),
  measuredAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Measured date must be YYYY-MM-DD.'),
  devicePlatform: z.enum(['android_sdk_future', 'manual_field_test']).optional().default('android_sdk_future'),
  consentRecorded: z.literal(true, {
    errorMap: () => ({ message: 'User consent is required before recording network telemetry.' }),
  }),
});

export type SubmitNetworkMeasurementInput = z.infer<typeof submitNetworkMeasurementSchema>;
