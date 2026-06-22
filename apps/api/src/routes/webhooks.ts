import { Router, Request, Response } from 'express';
import express from 'express';
import { stripe } from '../lib/stripe';
import { env } from '../config/env';
import { syncSubscription, cancelSubscription } from '../services/billing.service';
import { supabaseAdmin } from '../lib/supabase';
import Stripe from 'stripe';

export const webhooksRouter = Router();

// We need raw body for Stripe signature verification
webhooksRouter.post(
  '/stripe',
  express.raw({ type: 'application/json' }),
  async (req: Request, res: Response) => {
    const signature = req.headers['stripe-signature'];

    if (!signature) {
      return res.status(400).send('No signature found');
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(req.body, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error(`Webhook signature verification failed: ${errorMessage}`);
      return res.status(400).send(`Webhook Error: ${errorMessage}`);
    }

    // Idempotency check
    const { data: existingEvent, error: eventCheckError } = await supabaseAdmin
      .from('stripe_events')
      .select('id')
      .eq('event_id', event.id)
      .limit(1);

    if (eventCheckError) {
      console.error(`Error checking idempotency for event ${event.id}:`, eventCheckError.message);
      // Let it pass through if there's a DB read error, better to process than skip? 
      // But prompt says "insert event_id with ON CONFLICT DO NOTHING, skip if already processed"
      // Wait, let's just do an insert and check if it violates uniqueness.
    }

    if (existingEvent && existingEvent.length > 0) {
      console.log(`Skipping already processed event: ${event.id}`);
      return res.status(200).json({ received: true });
    }

    // Insert idempotency record
    const { error: insertError } = await supabaseAdmin
      .from('stripe_events')
      .insert({ event_id: event.id });

    if (insertError) {
      // If it's a unique violation, another thread processed it
      if (insertError.code === '23505') {
        console.log(`Skipping already processed event (concurrent): ${event.id}`);
        return res.status(200).json({ received: true });
      }
      console.error(`Error inserting event ${event.id} for idempotency:`, insertError.message);
    }

    // Process event
    try {
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object as Stripe.Checkout.Session;
          if (session.subscription) {
            await syncSubscription(session.subscription as string);
          }
          break;
        }
        case 'customer.subscription.created':
        case 'customer.subscription.updated': {
          const subscription = event.data.object as Stripe.Subscription;
          await syncSubscription(subscription.id);
          break;
        }
        case 'customer.subscription.deleted': {
          const subscription = event.data.object as Stripe.Subscription;
          await cancelSubscription(subscription.id);
          break;
        }
        default:
          // Unhandled event type
          break;
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error(`Error processing webhook event ${event.type}:`, errorMessage);
      // Prompt: Always return 200 to Stripe (even on logic errors — log instead)
    }

    res.status(200).json({ received: true });
  }
);
