"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Loader2, Calendar as CalendarIcon, CheckCircle2, ChevronRight, ArrowLeft } from 'lucide-react';
import { format, addDays } from 'date-fns';

interface OrgProfile {
  id: string;
  name: string;
  services: string[];
  timezone: string;
}

interface TimeSlot {
  time: string;
}

type Step = 'service' | 'date' | 'slot' | 'details' | 'confirmation';

export default function BookingPage() {
  const params = useParams();
  const orgSlug = params.orgSlug as string;

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<OrgProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [step, setStep] = useState<Step>('service');
  const [selectedService, setSelectedService] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const [formData, setFormData] = useState({
    clientName: '',
    clientEmail: '',
    clientPhone: '',
    notes: '',
  });

  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch(`http://localhost:8080/api/book/${orgSlug}`);
        if (!res.ok) throw new Error('Failed to load organization profile');
        const data = await res.json();
        setProfile(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };
    if (orgSlug) {
      fetchProfile();
    }
  }, [orgSlug]);

  useEffect(() => {
    const fetchSlots = async () => {
      if (!selectedDate || !profile) return;
      setSlotsLoading(true);
      try {
        const res = await fetch(`http://localhost:8080/api/book/${orgSlug}/slots?date=${selectedDate}`);
        if (!res.ok) throw new Error('Failed to load available slots');
        const data = await res.json();
        setSlots(data);
      } catch (err: unknown) {
        console.error(err);
      } finally {
        setSlotsLoading(false);
      }
    };
    if (step === 'slot') {
      fetchSlots();
    }
  }, [selectedDate, step, orgSlug, profile]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingLoading(true);
    try {
      const res = await fetch(`http://localhost:8080/api/book/${orgSlug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          serviceName: selectedService,
          appointmentAt: selectedSlot,
        }),
      });
      if (!res.ok) throw new Error('Booking failed');
      setStep('confirmation');
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'An error occurred while booking');
    } finally {
      setBookingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl shadow-sm text-center max-w-sm w-full">
          <p className="text-red-500 font-medium mb-2">Something went wrong</p>
          <p className="text-gray-600 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center py-12 px-4">
      <div className="w-full max-w-[480px]">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">{profile.name}</h1>
          <p className="text-gray-500 text-sm mt-1">Book an appointment</p>
        </div>

        {/* Card */}
        <div className="bg-white shadow-xl shadow-gray-200/50 rounded-2xl overflow-hidden border border-gray-100">
          
          {/* Progress bar */}
          {step !== 'confirmation' && (
            <div className="h-1 w-full bg-gray-100">
              <div 
                className="h-full bg-blue-600 transition-all duration-300"
                style={{
                  width: step === 'service' ? '25%' : step === 'date' ? '50%' : step === 'slot' ? '75%' : '100%'
                }}
              />
            </div>
          )}

          <div className="p-6">
            {step !== 'service' && step !== 'confirmation' && (
              <button 
                onClick={() => {
                  if (step === 'date') setStep('service');
                  if (step === 'slot') setStep('date');
                  if (step === 'details') setStep('slot');
                }}
                className="flex items-center text-sm text-gray-500 hover:text-gray-900 transition-colors mb-6"
              >
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back
              </button>
            )}

            {step === 'service' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Select a Service</h2>
                <div className="space-y-2">
                  {profile.services.map((service) => (
                    <button
                      key={service}
                      onClick={() => {
                        setSelectedService(service);
                        setStep('date');
                      }}
                      className="w-full flex items-center justify-between p-4 rounded-xl border border-gray-200 hover:border-blue-600 hover:bg-blue-50/50 transition-all text-left"
                    >
                      <span className="font-medium text-gray-900">{service}</span>
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 'date' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Select a Date</h2>
                <div className="grid grid-cols-2 gap-3">
                  {Array.from({ length: 14 }).map((_, i) => {
                    const date = addDays(new Date(), i);
                    const dateStr = format(date, 'yyyy-MM-dd');
                    const isSelected = selectedDate === dateStr;
                    return (
                      <button
                        key={dateStr}
                        onClick={() => {
                          setSelectedDate(dateStr);
                          setStep('slot');
                        }}
                        className={`p-4 rounded-xl border flex flex-col items-center justify-center transition-all ${
                          isSelected 
                            ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                            : 'border-gray-200 hover:border-blue-400 text-gray-700 bg-white'
                        }`}
                      >
                        <span className={`text-xs font-medium mb-1 ${isSelected ? 'text-blue-100' : 'text-gray-500'}`}>
                          {format(date, 'MMM')}
                        </span>
                        <span className="text-xl font-bold">{format(date, 'd')}</span>
                        <span className={`text-xs mt-1 ${isSelected ? 'text-blue-100' : 'text-gray-500'}`}>
                          {format(date, 'EEEE')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 'slot' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Select a Time</h2>
                <div className="mb-4 p-3 bg-gray-50 rounded-lg flex items-center text-sm text-gray-600">
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  {format(new Date(selectedDate), 'EEEE, MMMM d, yyyy')}
                </div>
                
                {slotsLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                  </div>
                ) : slots.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No available slots for this date.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3">
                    {slots.map((slot) => {
                      const timeStr = format(new Date(slot.time), 'h:mm a');
                      return (
                        <button
                          key={slot.time}
                          onClick={() => {
                            setSelectedSlot(slot.time);
                            setStep('details');
                          }}
                          className="p-3 rounded-xl border border-gray-200 hover:border-blue-600 hover:bg-blue-50/50 transition-all text-sm font-medium text-gray-700 flex items-center justify-center"
                        >
                          {timeStr}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {step === 'details' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Details</h2>
                
                <div className="mb-6 p-4 bg-gray-50 rounded-xl border border-gray-100 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Service</span>
                    <span className="font-medium text-gray-900">{selectedService}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">When</span>
                    <span className="font-medium text-gray-900">{format(new Date(selectedSlot), 'MMM d, h:mm a')}</span>
                  </div>
                </div>

                <form onSubmit={handleBook} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name <span className="text-red-500">*</span></label>
                    <input 
                      required
                      type="text" 
                      value={formData.clientName}
                      onChange={e => setFormData({...formData, clientName: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all"
                      placeholder="Jane Doe"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-red-500">*</span></label>
                    <input 
                      required
                      type="email" 
                      value={formData.clientEmail}
                      onChange={e => setFormData({...formData, clientEmail: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all"
                      placeholder="jane@example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone <span className="text-gray-400 font-normal">(Optional)</span></label>
                    <input 
                      type="tel" 
                      value={formData.clientPhone}
                      onChange={e => setFormData({...formData, clientPhone: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all"
                      placeholder="+1 (555) 000-0000"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notes <span className="text-gray-400 font-normal">(Optional)</span></label>
                    <textarea 
                      value={formData.notes}
                      onChange={e => setFormData({...formData, notes: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all"
                      rows={3}
                      placeholder="Any special requests..."
                    />
                  </div>

                  <button 
                    disabled={bookingLoading}
                    type="submit"
                    className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-xl transition-all shadow-md flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {bookingLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      'Confirm Booking'
                    )}
                  </button>
                </form>
              </div>
            )}

            {step === 'confirmation' && (
              <div className="py-8 flex flex-col items-center text-center animate-in zoom-in-95 duration-500">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle2 className="w-8 h-8 text-green-600" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Booking Confirmed!</h2>
                <p className="text-gray-600 mb-8 max-w-[280px]">
                  Your appointment for <strong>{selectedService}</strong> has been scheduled.
                </p>

                <div className="w-full p-4 bg-gray-50 rounded-xl border border-gray-100 text-left space-y-4">
                  <div className="flex items-start">
                    <CalendarIcon className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">{format(new Date(selectedSlot), 'EEEE, MMMM d, yyyy')}</p>
                      <p className="text-sm text-gray-500">{format(new Date(selectedSlot), 'h:mm a')}</p>
                    </div>
                  </div>
                </div>

                <button 
                  onClick={() => window.location.reload()}
                  className="mt-8 text-blue-600 font-medium text-sm hover:underline"
                >
                  Book another appointment
                </button>
              </div>
            )}

          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <a href="https://localpulse.com" className="inline-flex items-center text-xs font-medium text-gray-400 hover:text-gray-600 transition-colors">
            Powered by 
            <span className="text-gray-900 ml-1 flex items-center">
              <div className="w-3 h-3 bg-blue-600 rounded-full mr-1" />
              LocalPulse
            </span>
          </a>
        </div>

      </div>
    </div>
  );
}
