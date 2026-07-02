import React, { useState } from 'react';
import { Search, MapPin, Building, Check, Loader2 } from 'lucide-react';
import { reviewsApi, PlaceSearchResult } from '@/lib/api/reviews';

interface BusinessSetupModalProps {
  orgId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function BusinessSetupModal({ orgId, isOpen, onClose, onSuccess }: BusinessSetupModalProps) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<PlaceSearchResult[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<PlaceSearchResult | null>(null);
  
  const [platforms, setPlatforms] = useState({ google: true, yelp: false, facebook: false });
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !location) return;
    
    setIsSearching(true);
    try {
      const results = await reviewsApi.searchGooglePlaces(name, location);
      setSearchResults(results);
    } catch (err) {
      console.error(err);
      alert('Search failed. Check your API keys and try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleStartMonitoring = async () => {
    if (!selectedPlace) return;
    setIsSubmitting(true);
    try {
      await reviewsApi.addBusiness(orgId, selectedPlace.name, selectedPlace.placeId, undefined); // Mock yelp id empty for now
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      alert('Failed to add business.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 shadow-xl overflow-hidden">
        
        <div className="px-6 py-5 border-b border-slate-700 flex justify-between items-center">
          <h2 className="text-xl font-bold text-white">Add Business</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6">
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-1">Find your business</h3>
                <p className="text-sm text-slate-400">Enter your business name and city to search Google Places.</p>
              </div>

              <form onSubmit={handleSearch} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Business Name</label>
                  <div className="relative">
                    <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Joe's Coffee"
                      className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">City or Location</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-500" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g. New York, NY"
                      className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSearching}
                  className="w-full flex items-center justify-center py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
                >
                  {isSearching ? <Loader2 className="h-5 w-5 animate-spin" /> : <><Search className="h-5 w-5 mr-2" /> Search</>}
                </button>
              </form>

              {searchResults.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-sm font-medium text-slate-400 mb-3">Select your business:</h4>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                    {searchResults.map((place) => (
                      <div
                        key={place.placeId}
                        onClick={() => {
                          setSelectedPlace(place);
                          setStep(2);
                        }}
                        className="cursor-pointer flex items-start gap-3 p-3 rounded-xl border border-slate-700 bg-slate-800/50 hover:bg-slate-700 transition-colors"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
                          <Building className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="font-semibold text-white">{place.name}</div>
                          <div className="text-sm text-slate-400">{place.address}</div>
                          {place.rating && (
                            <div className="text-xs text-amber-400 mt-1 flex items-center">
                              <Check className="h-3 w-3 mr-1" /> {place.rating} rating ({place.totalRatings} reviews)
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && selectedPlace && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-1">Select platforms</h3>
                <p className="text-sm text-slate-400">Choose which platforms you want to monitor reviews for.</p>
              </div>

              <div className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10 flex items-center gap-4">
                <div className="bg-slate-800 p-2 rounded-lg"><Building className="h-6 w-6 text-indigo-400" /></div>
                <div>
                  <div className="font-bold text-white">{selectedPlace.name}</div>
                  <div className="text-sm text-slate-400">{selectedPlace.address}</div>
                </div>
              </div>

              <div className="space-y-3">
                <label className="flex items-center p-4 border border-slate-700 rounded-xl bg-slate-800 cursor-pointer hover:border-slate-600 transition-colors">
                  <input
                    type="checkbox"
                    checked={platforms.google}
                    onChange={(e) => setPlatforms({ ...platforms, google: e.target.checked })}
                    className="w-5 h-5 text-indigo-600 rounded border-slate-600 bg-slate-700 focus:ring-indigo-500 focus:ring-offset-slate-800"
                    disabled
                  />
                  <div className="ml-4 flex-1">
                    <div className="font-semibold text-white">Google Places</div>
                    <div className="text-xs text-slate-400">Required (Based on search)</div>
                  </div>
                  <span className="font-bold text-blue-500 text-xl">G</span>
                </label>

                <label className="flex items-center p-4 border border-slate-700 rounded-xl bg-slate-800 cursor-pointer hover:border-slate-600 transition-colors">
                  <input
                    type="checkbox"
                    checked={platforms.yelp}
                    onChange={(e) => setPlatforms({ ...platforms, yelp: e.target.checked })}
                    className="w-5 h-5 text-indigo-600 rounded border-slate-600 bg-slate-700 focus:ring-indigo-500 focus:ring-offset-slate-800"
                  />
                  <div className="ml-4 flex-1">
                    <div className="font-semibold text-white">Yelp</div>
                    <div className="text-xs text-slate-400">Match by name & address</div>
                  </div>
                  <span className="font-bold text-red-500 text-xl">Y</span>
                </label>

                <label className="flex items-center p-4 border border-slate-700 rounded-xl bg-slate-800 cursor-pointer hover:border-slate-600 transition-colors">
                  <input
                    type="checkbox"
                    checked={platforms.facebook}
                    onChange={(e) => setPlatforms({ ...platforms, facebook: e.target.checked })}
                    className="w-5 h-5 text-indigo-600 rounded border-slate-600 bg-slate-700 focus:ring-indigo-500 focus:ring-offset-slate-800"
                  />
                  <div className="ml-4 flex-1">
                    <div className="font-semibold text-white">Facebook</div>
                    <div className="text-xs text-slate-400">Match by name & address</div>
                  </div>
                  <span className="font-bold text-blue-600 text-xl">f</span>
                </label>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 py-2 px-4 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-lg transition-colors border border-slate-700"
                >
                  Back
                </button>
                <button
                  onClick={handleStartMonitoring}
                  disabled={isSubmitting}
                  className="flex-[2] py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center"
                >
                  {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Start Monitoring'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
