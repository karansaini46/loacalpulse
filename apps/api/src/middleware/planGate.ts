import { RequestHandler } from 'express';
import { AppError } from '../lib/errors';
import { PLAN_LIMITS, LimitResource } from '../constants/plans';
import { PlanTier } from '@localpulse/shared';
import { checkLimit } from '../services/usage.service';

const PLAN_ORDER: Record<string, number> = {
  [PlanTier.Free]: 0,
  [PlanTier.Pro]: 1,
  [PlanTier.Agency]: 2,
};

/**
 * Middleware that enforces a minimum plan tier.
 * Returns 403 with an upgrade message if the user's current plan is below the required tier.
 */
export const requirePlan = (minTier: 'pro' | 'agency'): RequestHandler => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    }

    const currentPlan = req.user.organization.planTier;

    if ((PLAN_ORDER[currentPlan] ?? 0) < (PLAN_ORDER[minTier] ?? 0)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'PLAN_REQUIRED',
          message: `This feature requires the ${minTier} plan. Upgrade to unlock it.`,
          requiredPlan: minTier,
          currentPlan,
          upgradeUrl: '/dashboard/billing',
        },
        timestamp: new Date().toISOString(),
      });
    }

    next();
  };
};

/**
 * Middleware that checks usage limits before allowing resource creation.
 * Delegates to usageService.checkLimit which throws on limit exceeded.
 */
export const requireLimit = (resource: LimitResource): RequestHandler => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
      }

      const { id: orgId, planTier } = req.user.organization;

      await checkLimit(orgId, planTier, resource);

      next();
    } catch (error) {
      if (error instanceof AppError && error.code === 'PLAN_LIMIT_REACHED') {
        const planKey = req.user!.organization.planTier as keyof typeof PLAN_LIMITS;
        const limit = PLAN_LIMITS[planKey][resource];

        return res.status(403).json({
          success: false,
          error: {
            code: 'PLAN_LIMIT_REACHED',
            resource,
            limit,
            message: `Upgrade to Pro to add more ${resource}.`,
            upgradeUrl: '/dashboard/billing',
          },
          timestamp: new Date().toISOString(),
        });
      }
      next(error);
    }
  };
};
