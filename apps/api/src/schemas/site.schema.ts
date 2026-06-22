import { z } from 'zod';

const CHECK_INTERVALS = [60, 300, 900, 1800, 3600] as const;

export const createSiteSchema = z.object({
  name: z.string().min(2, 'Site name must be at least 2 characters').max(80, 'Site name must be at most 80 characters'),
  url: z.string().url('Must be a valid URL'),
  checkIntervalSeconds: z.union([
    z.literal(60),
    z.literal(300),
    z.literal(900),
    z.literal(1800),
    z.literal(3600),
  ]).default(300),
  uptimeEnabled: z.boolean().default(true),
  analyticsEnabled: z.boolean().default(false),
});

export const updateSiteSchema = z.object({
  name: z.string().min(2, 'Site name must be at least 2 characters').max(80, 'Site name must be at most 80 characters').optional(),
  url: z.string().url('Must be a valid URL').optional(),
  checkIntervalSeconds: z.union([
    z.literal(60),
    z.literal(300),
    z.literal(900),
    z.literal(1800),
    z.literal(3600),
  ]).optional(),
  uptimeEnabled: z.boolean().optional(),
  analyticsEnabled: z.boolean().optional(),
});

export type CreateSiteInput = z.infer<typeof createSiteSchema>;
export type UpdateSiteInput = z.infer<typeof updateSiteSchema>;
