import { env } from '../config/env';

export interface YelpReview {
  externalId: string;
  reviewerName: string;
  rating: number;
  text: string;
  date: string;
  platform: 'yelp';
  raw_data: any;
}

export const yelpService = {
  async getBusinessReviews(yelpBusinessId: string): Promise<YelpReview[]> {
    const url = `https://api.yelp.com/v3/businesses/${yelpBusinessId}/reviews`;
    
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${env.YELP_API_KEY}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Yelp API failed with status: ${response.status}`);
    }

    const data = await response.json();
    const reviews = data.reviews || [];
    
    // Yelp returns up to 3 reviews on the free tier
    return reviews.map((review: any) => ({
      externalId: review.id,
      reviewerName: review.user?.name || 'Unknown',
      rating: review.rating,
      text: review.text,
      date: new Date(review.time_created).toISOString(),
      platform: 'yelp' as const,
      raw_data: review,
    }));
  }
};
