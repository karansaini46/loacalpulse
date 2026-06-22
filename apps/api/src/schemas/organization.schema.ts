import { z } from 'zod';
import { PlanTier, MemberRole } from '@localpulse/shared';

export const createOrgSchema = z.object({
  name: z.string().min(2).max(50),
  plan: z.nativeEnum(PlanTier).optional(),
});

export const updateOrgSchema = z.object({
  name: z.string().min(2).max(50).optional(),
});

export const inviteMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum([MemberRole.Admin, MemberRole.Member]),
});

export const updateRoleSchema = z.object({
  role: z.enum([MemberRole.Admin, MemberRole.Member]),
});
