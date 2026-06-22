import { z } from 'zod';
import { PlanTier } from '@localpulse/shared';

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  organizationId: z.string().uuid(),
});

export const OrganizationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  planTier: z.nativeEnum(PlanTier),
});

export const PaginationQuerySchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).default('1'),
  limit: z.string().regex(/^\d+$/).transform(Number).default('10'),
});
