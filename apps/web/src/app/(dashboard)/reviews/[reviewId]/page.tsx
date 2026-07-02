'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Star, Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import { reviewsApi, Review, Business } from '@/lib/api/reviews';
import { ResponseGenerator } from '@/components/reviews/ResponseGenerator';
import { useAuth } from '@/lib/auth'; // Using mock inside component

export default function ReviewDetailPage() {
  const params = useParams();
  const router = useRouter();
  const reviewId = params.reviewId as string;
  
  // Mock orgId for demo if not using real auth context
  const orgId = 'org-123';

  const [review, setReview] = useState<Review | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // In a real app we might fetch the single review by ID directly.
        // Since we don't have a single review endpoint in the API yet,
        // we can fetch all businesses for the org, then find the business, 
        // then fetch reviews. For simplicity, we assume we fetch the businesses,
        // then try to find the review. Wait, our `getReviews` takes `businessId`.
        // Let's implement a quick workaround or assume we have it.
        // Actually, we can fetch all businesses, and for each, fetch reviews until we find it.
        // A better approach is to add a `getReviewById` to the backend, but since we didn't,
        // we'll fetch all reviews for all businesses (inefficient but works for demo).
        const businesses = await reviewsApi.getBusinesses(orgId);
        
        let foundReview: Review | null = null;
        let foundBusiness: Business | null = null;
        
        for (const b of businesses) {
          const revs = await reviewsApi.getReviews(b.id, {});
          const match = revs.find(r => r.id === reviewId);
          if (match) {
            foundReview = match;
            foundBusiness = b;
            break;
          }
        }
        
        if (foundReview && foundBusiness) {
          setReview(foundReview);
          setBusiness(foundBusiness);
        } else {
          setError('Review not found');
        }
      } catch (err: any) {
        console.error(err);
        setError('Failed to load review details');
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [reviewId, orgId]);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (error || !review || !business) {
    return (
      <div className="max-w-3xl mx-auto p-6 mt-8">
        <button onClick={() => router.back()} className="flex items-center gap-2 text-slate-400 hover:text-white mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Reviews
        </button>
        <div className="flex flex-col items-center justify-center p-12 bg-slate-900 border border-slate-800 rounded-2xl text-center">
          <AlertTriangle className="w-12 h-12 text-amber-500 mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">{error || 'Review not found'}</h2>
          <p className="text-slate-400">The review you are looking for does not exist or you don't have access.</p>
        </div>
      </div>
    );
  }

  const date = new Date(review.date || review.created_at);
  const formattedDate = date.toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });

  return (
    <div className="max-w-4xl mx-auto p-6">
      <button 
        onClick={() => router.push('/reviews')} 
        className="flex items-center gap-2 text-slate-400 hover:text-slate-900 dark:hover:text-white mb-6 transition-colors font-medium"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Reviews
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Review Details Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <div className="flex items-start justify-between mb-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-5 w-5 ${
                          i < review.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-slate-100 text-slate-200 dark:fill-slate-800 dark:text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                    review.platform === 'google' 
                      ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20' 
                      : 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20'
                  }`}>
                    {review.platform.charAt(0).toUpperCase() + review.platform.slice(1)}
                  </span>
                </div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  {review.reviewerName || review.reviewer_name || 'Customer'}
                </h1>
              </div>
              
              <div className="flex items-center text-slate-500 dark:text-slate-400 text-sm">
                <Clock className="w-4 h-4 mr-1.5" />
                {formattedDate}
              </div>
            </div>

            <div className="prose prose-slate dark:prose-invert max-w-none">
              <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed text-lg">
                {review.reviewText || review.review_text || review.text || 'No text provided.'}
              </p>
            </div>
            
            <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="text-sm text-slate-500 dark:text-slate-400">
                Business: <span className="font-medium text-slate-900 dark:text-white">{business.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${review.response_sent ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {review.response_sent ? 'Responded' : 'Needs Response'}
                </span>
              </div>
            </div>
          </div>

          {/* AI Response Generator */}
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-indigo-500" />
              Craft your response
            </h2>
            <ResponseGenerator 
              reviewId={review.id} 
              review={review} 
              onStatusChange={(status) => setReview({...review, response_sent: status})}
            />
          </div>
        </div>

        {/* Sidebar Info (Optional) */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm sticky top-6">
            <h3 className="font-bold text-slate-900 dark:text-white mb-4">Response Guidelines</h3>
            <ul className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                <span><strong className="text-slate-900 dark:text-white block">Be Prompt</strong> Respond within 24-48 hours to show you care.</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                <span><strong className="text-slate-900 dark:text-white block">Stay Professional</strong> Never argue online. Take the conversation offline if needed.</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                <span><strong className="text-slate-900 dark:text-white block">Acknowledge Experience</strong> Validate their feelings even if you disagree with the facts.</span>
              </li>
              <li className="flex items-start gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                <span><strong className="text-slate-900 dark:text-white block">Keep it Brief</strong> Long responses can come across as defensive.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
