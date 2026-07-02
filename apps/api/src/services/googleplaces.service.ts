import { env } from '../config/env';

export interface PlaceSearchResult {
  placeId: string;
  name: string;
  address: string;
  rating?: number;
  totalRatings?: number;
}

export interface GoogleReview {
  externalId: string;
  reviewerName: string;
  rating: number;
  text: string;
  date: string;
  platform: 'google';
  raw_data: any;
}

export const googlePlacesService = {
  async searchBusiness(name: string, location: string): Promise<PlaceSearchResult[]> {
    const query = encodeURIComponent(`${name} ${location}`);
    const url = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${query}&type=establishment&key=${env.GOOGLE_PLACES_API_KEY}`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Google Places search failed with status: ${response.status}`);
    }

    const data = await response.json();
    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      throw new Error(`Google Places API Error: ${data.status} - ${data.error_message || ''}`);
    }

    const results = data.results || [];
    return results.slice(0, 5).map((place: any) => ({
      placeId: place.place_id,
      name: place.name,
      address: place.formatted_address,
      rating: place.rating,
      totalRatings: place.user_ratings_total,
    }));
  },

  async getBusinessReviews(placeId: string): Promise<GoogleReview[]> {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=reviews,rating,user_ratings_total&key=${env.GOOGLE_PLACES_API_KEY}`;
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Google Places details failed with status: ${response.status}`);
    }

    const data = await response.json();
    if (data.status !== 'OK') {
      throw new Error(`Google Places API Error: ${data.status} - ${data.error_message || ''}`);
    }

    const reviews = data.result?.reviews || [];
    
    return reviews.map((review: any) => ({
      externalId: `${placeId}_${review.time}`, // Google doesn't provide a unique review ID in this endpoint, usually time is used or author_url
      reviewerName: review.author_name,
      rating: review.rating,
      text: review.text,
      // Google returns time in Unix timestamp (seconds)
      date: new Date(review.time * 1000).toISOString(),
      platform: 'google' as const,
      raw_data: review,
    }));
  }
};
