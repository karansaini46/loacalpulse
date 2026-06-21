import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth';
import { createCheckoutSession, createPortalSession } from '../services/billing.service';
import { stripe } from '../lib/stripe';
import { env } from '../config/env';
import { AppError } from '../lib/errors';
import { PlanTier } from '@localpulse/shared';

export const billingRouter = Router();

billingRouter.use(authenticate);

const checkoutSchema = z.object({
  planTier: z.enum(['pro', 'agency']),
});

billingRouter.post('/checkout', async (req, res, next) => {
  try {
    const { planTier } = checkoutSchema.parse(req.body);
    const org = req.user?.organization;

    if (!org) {
      throw new AppError(403, 'FORBIDDEN', 'User is not part of an organization');
    }

    const successUrl = `${env.FRONTEND_URL}/dashboard/settings/billing?success=true`;
    const cancelUrl = `${env.FRONTEND_URL}/dashboard/settings/billing?canceled=true`;

    const url = await createCheckoutSession(
      {
        id: org.id,
        name: org.name,
        stripeCustomerId: req.user?.stripeCustomerId,
      },
      planTier as PlanTier,
      successUrl,
      cancelUrl
    );

    res.json({ success: true, data: { url } });
  } catch (error) {
    next(error);
  }
});

billingRouter.post('/portal', async (req, res, next) => {
  try {
    const org = req.user?.organization;
    const stripeCustomerId = req.user?.stripeCustomerId;

    if (!org) {
      throw new AppError(403, 'FORBIDDEN', 'User is not part of an organization');
    }

    const returnUrl = `${env.FRONTEND_URL}/dashboard/settings/billing`;

    const url = await createPortalSession(
      {
        id: org.id,
        stripeCustomerId,
      },
      returnUrl
    );

    res.json({ success: true, data: { url } });
  } catch (error) {
    next(error);
  }
});

billingRouter.get('/subscription', async (req, res, next) => {
  try {
    const org = req.user?.organization;
    const stripeCustomerId = req.user?.stripeCustomerId;

    if (!org) {
      throw new AppError(403, 'FORBIDDEN', 'User is not part of an organization');
    }

    if (!stripeCustomerId) {
      return res.json({
        success: true,
        data: {
          planTier: org.planTier,
          status: 'none',
          currentPeriodEnd: null,
          usage: {},
        },
      });
    }

    // Retrieve customer's active subscription
    const subscriptions = await stripe.subscriptions.list({
      customer: stripeCustomerId,
      status: 'active',
      limit: 1,
    });

    if (subscriptions.data.length === 0) {
      return res.json({
        success: true,
        data: {
          planTier: org.planTier,
          status: 'none',
          currentPeriodEnd: null,
          usage: {},
        },
      });
    }

    const subscription = subscriptions.data[0];

    res.json({
      success: true,
      data: {
        planTier: org.planTier,
        status: subscription.status,
        currentPeriodEnd: new Date(subscription.current_period_end * 1000).toISOString(),
        usage: {}, // Optional: could populate with usage records if using metered billing
      },
    });
  } catch (error) {
    next(error);
  }
});
