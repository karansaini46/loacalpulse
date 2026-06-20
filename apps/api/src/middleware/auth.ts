import { Request, Response, NextFunction, RequestHandler } from 'express';
import { supabaseAdmin } from '../lib/supabase';
import { AppError } from '../lib/errors';
import { PlanTier, MemberRole } from '@localpulse/shared';

const extractToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.split(' ')[1];
};

const resolveUser = async (req: Request): Promise<boolean> => {
  const token = extractToken(req);
  if (!token) return false;

  const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !user) {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }

  const targetOrgId = req.headers['x-organization-id'] as string | undefined;

  let query = supabaseAdmin
    .from('organization_members')
    .select(`
      role,
      organizations (
        id,
        name,
        slug,
        plan_tier,
        stripe_customer_id
      )
    `)
    .eq('user_id', user.id);

  if (targetOrgId) {
    query = query.eq('organization_id', targetOrgId);
  }

  const { data: members, error: orgError } = await query;

  if (orgError || !members || members.length === 0) {
    throw new AppError(403, 'FORBIDDEN', 'User does not belong to any organization or the specified organization.');
  }

  const member = members[0];
  const org = member.organizations as any;

  if (!org || Array.isArray(org)) {
      throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Unexpected organization data format');
  }

  req.user = {
    id: user.id,
    email: user.email ?? '',
    organization: {
      id: org.id,
      name: org.name,
      slug: org.slug,
      planTier: org.plan_tier as PlanTier,
    },
    role: member.role as MemberRole,
    stripeCustomerId: org.stripe_customer_id || null,
  };

  return true;
};

export const authenticate: RequestHandler = async (req, res, next) => {
  try {
    const hasUser = await resolveUser(req);
    if (!hasUser) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    next();
  } catch (error) {
    next(error);
  }
};

export const optionalAuth: RequestHandler = async (req, res, next) => {
  try {
    await resolveUser(req);
    next();
  } catch (error) {
    if (error instanceof AppError && (error.code === 'UNAUTHORIZED' || error.code === 'FORBIDDEN')) {
      next();
    } else {
      next(error);
    }
  }
};
