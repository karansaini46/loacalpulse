import { api } from '@/lib/api';

export interface Business {
  id: string;
  organization_id: string;
  name: string;
  google_place_id: string | null;
  yelp_business_id: string | null;
  facebook_page_id: string | null;
  tripadvisor_id: string | null;
  average_rating: number;
  total_reviews: number;
  created_at: string;
}

export interface Review {
  id: string;
  business_id: string;
  platform: 'google' | 'yelp' | 'facebook' | 'tripadvisor';
  reviewer_name: string;
  rating: number;
  review_text: string | null;
  review_date: string;
  external_id: string;
  response_sent: boolean;
  created_at: string;
}

export interface PlaceSearchResult {
  placeId: string;
  name: string;
  address: string;
  rating?: number;
  totalRatings?: number;
}

export const reviewsApi = {
  getBusinesses: async (orgId: string): Promise<Business[]> => {
    const { data } = await api.get<{ data: Business[] }>(`/reviews/businesses?orgId=${orgId}`);
    return data.data;
  },

  searchGooglePlaces: async (name: string, location: string): Promise<PlaceSearchResult[]> => {
    const { data } = await api.get<{ data: PlaceSearchResult[] }>(
      `/reviews/businesses/search?name=${encodeURIComponent(name)}&location=${encodeURIComponent(location)}`
    );
    return data.data;
  },

  addBusiness: async (orgId: string, name: string, googlePlaceId?: string, yelpBusinessId?: string): Promise<Business> => {
    const { data } = await api.post<{ data: Business }>('/reviews/businesses', {
      orgId,
      name,
      google_place_id: googlePlaceId,
      yelp_business_id: yelpBusinessId,
    });
    return data.data;
  },

  deleteBusiness: async (id: string): Promise<void> => {
    await api.delete(`/reviews/businesses/${id}`);
  },

  getReviews: async (
    businessId: string, 
    filters?: { platform?: string; rating?: string; responded?: string }
  ): Promise<Review[]> => {
    let url = `/reviews/businesses/${businessId}/reviews`;
    const params = new URLSearchParams();
    if (filters?.platform) params.append('platform', filters.platform);
    if (filters?.rating) params.append('rating', filters.rating);
    if (filters?.responded) params.append('responded', filters.responded);
    
    if (params.toString()) {
      url += `?${params.toString()}`;
    }

    const { data } = await api.get<{ data: Review[] }>(url);
    return data.data;
  },

  toggleReviewResponse: async (reviewId: string, responded: boolean): Promise<Review> => {
    const { data } = await api.patch<{ data: Review }>(`/reviews/${reviewId}/responded`, {
      responded
    });
    return data.data;
  },

  generateAIResponse: async (reviewId: string): Promise<{ style: string; text: string }[]> => {
    const { data } = await api.post<{ data: { style: string; text: string }[] }>(`/reviews/${reviewId}/generate-response`, {});
    return data.data;
  }
};
