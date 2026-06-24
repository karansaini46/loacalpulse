import { PlanTier, MemberRole } from '@localpulse/shared';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        organization: { id: string; name: string; slug: string; planTier: PlanTier; };
        role: MemberRole;
        stripeCustomerId: string | null;
      };
      organizationId?: string;
    }
  }
}
