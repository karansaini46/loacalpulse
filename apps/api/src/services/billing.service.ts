import { PlanTier } from '@localpulse/shared';
import { stripe, getOrCreateCustomer } from '../lib/stripe';
import { env } from '../config/env';
import { supabaseAdmin } from '../lib/supabase';
import { AppError } from '../lib/errors';

/**
 * Creates a Stripe Checkout Session for a subscription.
 */
export async function createCheckoutSession(
  org: { id: string; name: string; stripeCustomerId?: string | null },
  planTier: PlanTier,
  successUrl: string,
  cancelUrl: string
): Promise<string> {
  if (planTier === PlanTier.Free) {
    throw new AppError(400, 'BAD_REQUEST', 'Cannot create checkout session for free plan');
  }

  const customerId = await getOrCreateCustomer(org);

  const priceId = planTier === PlanTier.Pro ? env.STRIPE_PRICE_PRO_MONTHLY : env.STRIPE_PRICE_AGENCY_MONTHLY;

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    subscription_data: {
      metadata: {
        organizationId: org.id,
      },
      // Optional: 7-day trial for pro, but the prompt says "Include trial if applicable (7-day free trial for Pro)".
      trial_period_days: planTier === PlanTier.Pro ? 7 : undefined,
    },
    client_reference_id: org.id,
  });

  if (!session.url) {
    throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to create checkout session URL');
  }

  return session.url;
}

/**
 * Creates a Stripe Billing Portal Session.
 */
export async function createPortalSession(
  org: { id: string; stripeCustomerId?: string | null },
  returnUrl: string
): Promise<string> {
  if (!org.stripeCustomerId) {
    throw new AppError(400, 'BAD_REQUEST', 'Organization does not have a connected Stripe account');
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: org.stripeCustomerId,
    return_url: returnUrl,
  });

  return session.url;
}

/**
 * Helper to determine PlanTier from Stripe Price ID
 */
function getPlanTierFromPriceId(priceId: string): PlanTier {
  if (priceId === env.STRIPE_PRICE_PRO_MONTHLY) return PlanTier.Pro;
  if (priceId === env.STRIPE_PRICE_AGENCY_MONTHLY) return PlanTier.Agency;
  return PlanTier.Free;
}

/**
 * Synchronizes a Stripe subscription to the database.
 */
export async function syncSubscription(subscriptionId: string): Promise<void> {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const organizationId = subscription.metadata.organizationId;
  const customerId = typeof subscription.customer === 'string' ? subscription.customer : subscription.customer.id;

  // We need an organizationId to link this back if it was set
  // If not found in metadata, we might need to find by customerId
  let targetOrgId = organizationId;
  
  if (!targetOrgId) {
    const { data: orgs } = await supabaseAdmin
      .from('organizations')
      .select('id')
      .eq('stripe_customer_id', customerId)
      .limit(1);
    
    if (orgs && orgs.length > 0) {
      targetOrgId = orgs[0].id;
    }
  }

  if (!targetOrgId) {
    console.warn(`Could not sync subscription ${subscriptionId}: no matching organization found.`);
    return;
  }

  const priceId = subscription.items.data[0].price.id;
  const planTier = getPlanTierFromPriceId(priceId);

  // If status is canceled or past_due or unpaid etc, we might want to drop them to free
  // Stripe statuses: active, past_due, unpaid, canceled, incomplete, incomplete_expired, trialing
  const activeStatuses = ['active', 'trialing'];
  const finalPlanTier = activeStatuses.includes(subscription.status) ? planTier : PlanTier.Free;

  const { error } = await supabaseAdmin
    .from('organizations')
    .update({
      plan_tier: finalPlanTier,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: customerId,
    })
    .eq('id', targetOrgId);

  if (error) {
    throw new Error(`Failed to sync subscription to DB: ${error.message}`);
  }
}

/**
 * Cancels a subscription locally (called from webhook when deleted in Stripe)
 */
export async function cancelSubscription(subscriptionId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('organizations')
    .update({
      plan_tier: PlanTier.Free,
      stripe_subscription_id: null,
    })
    .eq('stripe_subscription_id', subscriptionId);

  if (error) {
    throw new Error(`Failed to cancel subscription in DB: ${error.message}`);
  }
}
