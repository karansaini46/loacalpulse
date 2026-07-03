'use client';

import React, { useState, useEffect } from 'react';
import { Star, MessageCircle, AlertTriangle, Plus, Filter, RefreshCw, LayoutDashboard } from 'lucide-react';
import { ReviewCard } from '@/components/reviews/ReviewCard';
import { BusinessSetupModal } from '@/components/reviews/BusinessSetupModal';
import { reviewsApi, Business, Review } from '@/lib/api/reviews';
import Link from 'next/link';

export default function ReviewsDashboard() {
  // Mock orgId for demo
  const orgId = 'org-123';

  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(null);
  
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  
  const [filters, setFilters] = useState({
    platform: 'all',
    rating: 'all',
    responded: 'all'
  });

  const fetchBusinesses = async () => {
    try {
      const data = await reviewsApi.getBusinesses(orgId);
      setBusinesses(data);
      if (data.length > 0 && !activeBusinessId) {
        setActiveBusinessId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to fetch businesses:', err);
    }
  };

  const fetchReviews = async () => {
    if (!activeBusinessId) return;
    setLoading(true);
    try {
      const activeFilters = {
        platform: filters.platform !== 'all' ? filters.platform : undefined,
        rating: filters.rating !== 'all' ? filters.rating : undefined,
        responded: filters.responded !== 'all' ? filters.responded === 'true' ? 'true' : 'false' : undefined,
      };
      
      const data = await reviewsApi.getReviews(activeBusinessId, activeFilters);
      setReviews(data);
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBusinesses();
  }, [orgId]);

  useEffect(() => {
    fetchReviews();
  }, [activeBusinessId, filters]);

  const activeBusiness = businesses.find(b => b.id === activeBusinessId);

  const handleToggleResponse = async (id: string, currentlyResponded: boolean) => {
    try {
      await reviewsApi.toggleReviewResponse(id, !currentlyResponded);
      // Optimistically update
      setReviews(reviews.map(r => r.id === id ? { ...r, response_sent: !currentlyResponded } : r));
    } catch (err) {
      console.error('Failed to toggle response:', err);
    }
  };

  if (loading && businesses.length === 0) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (businesses.length === 0) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-10 max-w-3xl mx-auto text-center mt-12 dark:bg-slate-900 dark:border-slate-800">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 dark:bg-indigo-500/10 dark:text-indigo-400">
            <Star className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-3 dark:text-white">Start Monitoring Reviews</h2>
          <p className="text-slate-600 mb-8 max-w-lg mx-auto dark:text-slate-400">
            Connect your Google and Yelp profiles to automatically aggregate, monitor, and respond to all your customer reviews in one place.
          </p>
          <button
            onClick={() => setIsSetupOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-5 w-5" />
            Setup Business Profile
          </button>
        </div>

        <BusinessSetupModal 
          orgId={orgId} 
          isOpen={isSetupOpen} 
          onClose={() => setIsSetupOpen(false)} 
          onSuccess={() => {
            fetchBusinesses();
          }} 
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Review Monitor</h1>
        </div>
        
        <button
          onClick={() => setIsSetupOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Business
        </button>
      </div>

      {/* Business Tabs */}
      <div className="flex space-x-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/50 mb-8 overflow-x-auto custom-scrollbar">
        {businesses.map((business) => (
          <button
            key={business.id}
            onClick={() => setActiveBusinessId(business.id)}
            className={`flex-shrink-0 flex items-center justify-center whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-medium transition-all ${
              activeBusinessId === business.id
                ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-700 dark:text-white'
                : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-white'
            }`}
          >
            {business.name}
          </button>
        ))}
      </div>

      {activeBusiness && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Stats & Filters */}
          <div className="lg:col-span-1 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-4 mb-6">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-500">
                  <Star className="h-8 w-8 fill-current" />
                </div>
                <div>
                  <div className="text-3xl font-bold text-slate-900 dark:text-white">
                    {activeBusiness.average_rating.toFixed(1)}
                  </div>
                  <div className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    Average Rating
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Total Reviews</span>
                  </div>
                  <span className="font-semibold text-slate-900 dark:text-white">{activeBusiness.total_reviews}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 mb-4">
                <Filter className="h-4 w-4 text-slate-400" />
                <h3 className="font-semibold text-slate-900 dark:text-white">Filters</h3>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Platform</label>
                  <select
                    value={filters.platform}
                    onChange={(e) => setFilters({ ...filters, platform: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="all">All Platforms</option>
                    <option value="google">Google</option>
                    <option value="yelp">Yelp</option>
                    <option value="facebook">Facebook</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Rating</label>
                  <select
                    value={filters.rating}
                    onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="all">All Stars</option>
                    <option value="5">5 Stars</option>
                    <option value="4-5">4-5 Stars</option>
                    <option value="3">3 Stars</option>
                    <option value="1-2">1-2 Stars</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Status</label>
                  <select
                    value={filters.responded}
                    onChange={(e) => setFilters({ ...filters, responded: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="all">All Reviews</option>
                    <option value="true">Responded</option>
                    <option value="false">Unresponded</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Main Feed */}
          <div className="lg:col-span-3">
            {loading ? (
              <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                <RefreshCw className="h-6 w-6 animate-spin text-indigo-500" />
              </div>
            ) : reviews.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 text-center dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                  <AlertTriangle className="h-6 w-6 text-slate-400" />
                </div>
                <h3 className="mb-1 text-lg font-semibold text-slate-900 dark:text-white">No reviews found</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">Try adjusting your filters or wait for the next sync.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <ReviewCard 
                    key={review.id} 
                    review={review} 
                    onToggleResponse={handleToggleResponse}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <BusinessSetupModal 
        orgId={orgId} 
        isOpen={isSetupOpen} 
        onClose={() => setIsSetupOpen(false)} 
        onSuccess={() => fetchBusinesses()} 
      />
    </div>
  );
}
