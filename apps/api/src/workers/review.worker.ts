import { Worker, Job } from 'bullmq';
import { redisClient } from '../lib/redis';
import { supabaseAdmin } from '../lib/supabase';
import { googlePlacesService, GoogleReview } from '../services/googleplaces.service';
import { yelpService, YelpReview } from '../services/yelp.service';
import { alertService } from '../services/alert.service';
import { env } from '../config/env';

export const REVIEW_QUEUE_NAME = 'review-sync-queue';

export async function processReviewSync(job: Job) {
  const { businessId } = job.data;
  if (!businessId) throw new Error('Missing businessId in job data');

  const { data: business, error: businessError } = await supabaseAdmin
    .from('businesses')
    .select('*')
    .eq('id', businessId)
    .single();

  if (businessError || !business) {
    throw new Error(`Failed to fetch business ${businessId}`);
  }

  const allReviews: Array<GoogleReview | YelpReview> = [];

  // 1. Fetch Google Reviews
  if (business.google_place_id) {
    try {
      const googleReviews = await googlePlacesService.getBusinessReviews(business.google_place_id);
      allReviews.push(...googleReviews);
    } catch (err) {
      console.error(`Failed to fetch Google reviews for ${business.id}:`, err);
    }
  }

  // 2. Fetch Yelp Reviews
  if (business.yelp_business_id) {
    try {
      const yelpReviews = await yelpService.getBusinessReviews(business.yelp_business_id);
      allReviews.push(...yelpReviews);
    } catch (err) {
      console.error(`Failed to fetch Yelp reviews for ${business.id}:`, err);
    }
  }

  let newReviewsCount = 0;
  let totalRatingSum = 0;
  let totalReviewsCount = 0;

  // Process and insert reviews
  for (const review of allReviews) {
    // Check if external_id already exists for this business + platform
    const { data: existing, error: existError } = await supabaseAdmin
      .from('reviews')
      .select('id')
      .eq('business_id', businessId)
      .eq('platform', review.platform)
      .eq('external_id', review.externalId)
      .maybeSingle();

    if (!existing) {
      newReviewsCount++;
      // Insert new review
      await supabaseAdmin.from('reviews').insert({
        business_id: businessId,
        platform: review.platform,
        reviewer_name: review.reviewerName,
        rating: review.rating,
        review_text: review.text,
        review_date: review.date,
        external_id: review.externalId,
        raw_data: review.raw_data
      });

      // Send alert if rating <= 2
      if (review.rating <= 2) {
        await alertService.sendReviewAlert(business, review);
      }
    }
  }

  // Fetch all reviews to recalculate stats
  const { data: currentReviews, error: calcError } = await supabaseAdmin
    .from('reviews')
    .select('rating')
    .eq('business_id', businessId);

  if (!calcError && currentReviews) {
    totalReviewsCount = currentReviews.length;
    totalRatingSum = currentReviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = totalReviewsCount > 0 ? Number((totalRatingSum / totalReviewsCount).toFixed(1)) : 0;

    await supabaseAdmin
      .from('businesses')
      .update({
        average_rating: averageRating,
        total_reviews: totalReviewsCount,
        updated_at: new Date().toISOString()
      })
      .eq('id', businessId);
  }

  return { businessId, newReviewsCount, totalReviewsCount };
}

import { addRepeatableReviewCheck, reviewQueue } from '../lib/queue';

let reviewWorker: Worker | null = null;

export async function initializeReviewWorker() {
  if (reviewWorker) return;
  
  reviewWorker = new Worker(
    REVIEW_QUEUE_NAME,
    processReviewSync,
    {
      // @ts-expect-error
      connection: redisClient,
      concurrency: env.WORKER_CONCURRENCY,
    }
  );

  reviewWorker.on('completed', (job) => {
    console.log(`[Review Worker] Job ${job.id} completed for business ${job.data.businessId}`);
  });

  reviewWorker.on('failed', (job, err) => {
    console.error(`[Review Worker] Job ${job?.id} failed:`, err);
  });

  console.log('Review Sync Worker started');

  // Load all businesses to schedule them
  const { data: businesses, error } = await supabaseAdmin
    .from('businesses')
    .select('id, organization_id, organizations(plan_tier)');

  if (!error && businesses) {
    for (const b of businesses) {
      const plan = (b.organizations as any)?.plan_tier || 'free';
      const intervalHours = (plan === 'pro' || plan === 'agency') ? 6 : 24;
      await addRepeatableReviewCheck(b.id, intervalHours * 3600 * 1000);
    }
  }
}

