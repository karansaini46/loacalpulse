import { supabaseAdmin } from '../lib/supabase';
import { googlePlacesService, GoogleReview } from '../services/googleplaces.service';
import { yelpService, YelpReview } from '../services/yelp.service';
import { alertService } from '../services/alert.service';

interface FetchReviewsResult {
  businessId: string;
  newReviewsCount: number;
  totalReviewsCount: number;
}

/**
 * Fetch reviews from all configured platforms for a given business.
 * Inserts new reviews into the DB, recalculates stats, and triggers alerts for bad reviews.
 */
export async function fetchReviews(businessId: string): Promise<FetchReviewsResult> {
  // 1. Load business from DB
  const { data: business, error: businessError } = await supabaseAdmin
    .from('businesses')
    .select('*')
    .eq('id', businessId)
    .single();

  if (businessError || !business) {
    throw new Error(`Failed to fetch business ${businessId}: ${businessError?.message}`);
  }

  const allReviews: Array<GoogleReview | YelpReview> = [];

  // 2. Fetch Google Reviews
  if (business.google_place_id) {
    try {
      const googleReviews = await googlePlacesService.getBusinessReviews(business.google_place_id);
      allReviews.push(...googleReviews);
    } catch (err) {
      console.error(`[fetch-reviews] Google fetch failed for business ${business.id}:`, err);
    }
  }

  // 3. Fetch Yelp Reviews
  if (business.yelp_business_id) {
    try {
      const yelpReviews = await yelpService.getBusinessReviews(business.yelp_business_id);
      allReviews.push(...yelpReviews);
    } catch (err) {
      console.error(`[fetch-reviews] Yelp fetch failed for business ${business.id}:`, err);
    }
  }

  let newReviewsCount = 0;

  // 4. Process and insert new reviews
  for (const review of allReviews) {
    const { data: existing } = await supabaseAdmin
      .from('reviews')
      .select('id')
      .eq('business_id', businessId)
      .eq('platform', review.platform)
      .eq('external_id', review.externalId)
      .maybeSingle();

    if (!existing) {
      newReviewsCount++;

      await supabaseAdmin.from('reviews').insert({
        business_id: businessId,
        platform: review.platform,
        reviewer_name: review.reviewerName,
        rating: review.rating,
        review_text: review.text,
        review_date: review.date,
        external_id: review.externalId,
        raw_data: review.raw_data,
      });

      // 5. Send alert for bad reviews (rating <= 2)
      if (review.rating <= 2) {
        try {
          await alertService.sendReviewAlert(business, review);
        } catch (alertErr) {
          console.error(`[fetch-reviews] Alert failed for review ${review.externalId}:`, alertErr);
        }
      }
    }
  }

  // 6. Recalculate business stats
  const { data: currentReviews, error: calcError } = await supabaseAdmin
    .from('reviews')
    .select('rating')
    .eq('business_id', businessId);

  let totalReviewsCount = 0;

  if (!calcError && currentReviews) {
    totalReviewsCount = currentReviews.length;
    const totalRatingSum = currentReviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = totalReviewsCount > 0
      ? Number((totalRatingSum / totalReviewsCount).toFixed(1))
      : 0;

    await supabaseAdmin
      .from('businesses')
      .update({
        average_rating: averageRating,
        total_reviews: totalReviewsCount,
        updated_at: new Date().toISOString(),
      })
      .eq('id', businessId);
  }

  return { businessId, newReviewsCount, totalReviewsCount };
}
