import { useState } from 'react';
import { Star, MessageCircle, ExternalLink } from 'lucide-react';
import { Review } from '@/lib/api/reviews';
import Link from 'next/link';

interface ReviewCardProps {
  review: Review;
  onToggleResponse?: (id: string, currentlyResponded: boolean) => Promise<void>;
}

export function ReviewCard({ review, onToggleResponse }: ReviewCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'google':
        return <span className="font-bold text-blue-500">G</span>;
      case 'yelp':
        return <span className="font-bold text-red-500">Y</span>;
      case 'facebook':
        return <span className="font-bold text-blue-600">f</span>;
      default:
        return <Star className="h-4 w-4 text-slate-400" />;
    }
  };

  const handleToggleResponse = async () => {
    if (!onToggleResponse) return;
    setIsUpdating(true);
    try {
      await onToggleResponse(review.id, review.response_sent);
    } finally {
      setIsUpdating(false);
    }
  };

  const textToDisplay = review.review_text || 'No text provided.';
  const isLong = textToDisplay.length > 150;
  const displayText = isExpanded ? textToDisplay : textToDisplay.slice(0, 150) + (isLong ? '...' : '');

  const formattedDate = new Date(review.review_date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className="rounded-xl border border-slate-700 bg-slate-800 p-5 shadow-sm transition-all hover:border-slate-600">
      <div className="mb-4 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-700">
            {getPlatformIcon(review.platform)}
          </div>
          <div>
            <h4 className="font-semibold text-white">{review.reviewer_name}</h4>
            <div className="flex items-center gap-2">
              <div className="flex">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3 w-3 ${
                      i < review.rating ? 'fill-yellow-400 text-yellow-400' : 'fill-slate-600 text-slate-600'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-slate-400">{formattedDate}</span>
            </div>
          </div>
        </div>
        
        {review.response_sent ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-1 text-xs font-medium text-green-400">
            <MessageCircle className="h-3 w-3" />
            Responded
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-1 text-xs font-medium text-amber-400">
            <ExternalLink className="h-3 w-3" />
            Needs Response
          </span>
        )}
      </div>

      <div className="mb-4">
        <p className="text-sm text-slate-300">
          {displayText}
        </p>
        {isLong && (
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="mt-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
          >
            {isExpanded ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>

      <div className="flex items-center justify-end gap-4 border-t border-slate-700 pt-3">
        <button
          onClick={handleToggleResponse}
          disabled={isUpdating || !onToggleResponse}
          className={`text-xs font-medium transition-colors ${
            review.response_sent
              ? 'text-slate-400 hover:text-white'
              : 'text-indigo-400 hover:text-indigo-300'
          } disabled:opacity-50`}
        >
          {isUpdating 
            ? 'Updating...' 
            : review.response_sent 
              ? 'Mark as Unresponded' 
              : 'Mark as Responded'}
        </button>
        <Link
          href={`/reviews/${review.id}`}
          className="text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
        >
          <Star className="w-3 h-3" />
          Respond with AI
        </Link>
      </div>
    </div>
  );
}
