import Stripe from 'stripe';
import { env } from '../config/env';
import { supabaseAdmin } from './supabase';

export const stripe = new Stripe(env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-04-10',
});

/**
 * Gets or creates a Stripe customer for an organization.
 * @param org The organization object containing id, name, and stripeCustomerId
 * @returns The Stripe customer ID
 */
export async function getOrCreateCustomer(org: { id: string; name: string; stripeCustomerId?: string | null }): Promise<string> {
  if (org.stripeCustomerId) {
    return org.stripeCustomerId;
  }

  const customer = await stripe.customers.create({
    name: org.name,
    metadata: {
      organizationId: org.id,
    },
  });

  const { error } = await supabaseAdmin
    .from('organizations')
    .update({ stripe_customer_id: customer.id })
    .eq('id', org.id);

  if (error) {
    throw new Error(`Failed to update organization with Stripe customer ID: ${error.message}`);
  }

  return customer.id;
}
