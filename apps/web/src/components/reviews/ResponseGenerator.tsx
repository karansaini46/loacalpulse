import React, { useState } from 'react';
import { Loader2, Copy, Check, Sparkles, RefreshCw } from 'lucide-react';
import { reviewsApi, Review, Business } from '@/lib/api/reviews';

interface ResponseGeneratorProps {
  reviewId: string;
  review: Review;
  business: Business;
  onStatusChange?: (responded: boolean) => void;
}

export function ResponseGenerator({ reviewId, review, onStatusChange }: ResponseGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [variants, setVariants] = useState<{ style: string; text: string }[]>([]);
  const [activeTab, setActiveTab] = useState<string>('formal');
  const [editedText, setEditedText] = useState<{ [key: string]: string }>({});
  const [copied, setCopied] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateResponses = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const generated = await reviewsApi.generateAIResponse(reviewId);
      setVariants(generated);
      
      const newEditedText: { [key: string]: string } = {};
      generated.forEach(v => {
        newEditedText[v.style.toLowerCase()] = v.text;
      });
      setEditedText(newEditedText);
      setActiveTab(generated[0]?.style.toLowerCase() || 'formal');
    } catch (err: unknown) {
      console.error(err);
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Generation failed, try again');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    const text = editedText[activeTab];
    if (!text) return;
    
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMarkAsResponded = async () => {
    setIsUpdatingStatus(true);
    try {
      await reviewsApi.toggleReviewResponse(reviewId, true);
      if (onStatusChange) {
        onStatusChange(true);
      }
    } catch (err: unknown) {
      console.error(err);
      if (err instanceof Error) {
        alert('Failed to mark as responded: ' + err.message);
      } else {
        alert('Failed to mark as responded');
      }
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (isGenerating) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-slate-900 border border-slate-800 rounded-xl">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-4" />
        <p className="text-white font-medium">Generating 3 response templates...</p>
        <p className="text-slate-400 text-sm mt-2">This may take a few seconds.</p>
      </div>
    );
  }

  if (variants.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-slate-900 border border-slate-800 rounded-xl">
        <div className="w-16 h-16 bg-indigo-500/10 text-indigo-400 rounded-full flex items-center justify-center mb-4">
          <Sparkles className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-semibold text-white mb-2">AI Response Assistant</h3>
        <p className="text-slate-400 text-sm text-center max-w-md mb-6">
          Generate professional, empathetic response templates tailored to this specific review. You can edit them before posting to {review.platform}.
        </p>
        
        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
            {error}
          </div>
        )}
        
        <button
          onClick={generateResponses}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          Generate AI Responses
        </button>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800 p-2">
        <div className="flex gap-1">
          {variants.map((v) => (
            <button
              key={v.style}
              onClick={() => setActiveTab(v.style.toLowerCase())}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
                activeTab === v.style.toLowerCase()
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              {v.style}
            </button>
          ))}
        </div>
        <button
          onClick={generateResponses}
          className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-400 hover:text-white transition-colors"
          title="Regenerate responses"
        >
          <RefreshCw className="w-4 h-4" />
          <span className="hidden sm:inline">Regenerate</span>
        </button>
      </div>

      <div className="p-4">
        <textarea
          value={editedText[activeTab] || ''}
          onChange={(e) => setEditedText({ ...editedText, [activeTab]: e.target.value })}
          className="w-full h-40 bg-slate-800 border border-slate-700 rounded-lg p-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          placeholder="AI response template..."
        />
        
        <div className="flex flex-col sm:flex-row items-center gap-3 justify-between mt-4">
          <p className="text-xs text-slate-500 flex-1">
            * This is a suggestion. Copy and paste it to the actual platform to respond. We never post on your behalf.
          </p>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={handleCopy}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg font-medium transition-colors border border-slate-700"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button
              onClick={handleMarkAsResponded}
              disabled={isUpdatingStatus || review.response_sent}
              className="flex-[2] sm:flex-none flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              {isUpdatingStatus ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {review.response_sent ? 'Responded' : 'Mark as Responded'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
