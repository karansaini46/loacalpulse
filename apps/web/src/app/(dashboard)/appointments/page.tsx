'use client';

import React, { useState, useEffect } from 'react';
import { Plus, List as ListIcon, Calendar as CalendarIcon, Clock, CheckCircle, XCircle, CalendarDays } from 'lucide-react';
import { AppointmentList } from '@/components/appointments/AppointmentList';
import { AppointmentCalendar } from '@/components/appointments/AppointmentCalendar';
import { AppointmentForm } from '@/components/appointments/AppointmentForm';
import { ReminderSettings } from '@/components/appointments/ReminderSettings';
import { AppointmentStatus } from '@localpulse/shared';

export default function AppointmentsPage() {
  const [view, setView] = useState<'list' | 'calendar' | 'settings'>('list');
  const [showForm, setShowForm] = useState(false);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [stats, setStats] = useState({
    scheduled: 0,
    completed: 0,
    noShows: 0,
    upcoming: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'x-organization-id': localStorage.getItem('organizationId') || '',
      };

      const [apptsRes, statsRes] = await Promise.all([
        fetch('/api/appointments', { headers }),
        fetch('/api/appointments/stats/today', { headers })
      ]);

      const apptsData = await apptsRes.json();
      const statsData = await statsRes.json();

      if (apptsData.success) setAppointments(apptsData.data);
      if (statsData.success) setStats(statsData.data);
    } catch (error) {
      console.error('Failed to fetch appointments data', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleStatusChange = async (id: string, status: AppointmentStatus) => {
    try {
      await fetch(`/api/appointments/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'x-organization-id': localStorage.getItem('organizationId') || '',
        },
        body: JSON.stringify({ status }),
      });
      fetchData();
    } catch (error) {
      console.error('Failed to update status', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this appointment?')) return;
    try {
      await fetch(`/api/appointments/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'x-organization-id': localStorage.getItem('organizationId') || '',
        },
      });
      fetchData();
    } catch (error) {
      console.error('Failed to delete appointment', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Appointments</h1>
          <p className="text-sm text-slate-400">Manage your bookings and schedule.</p>
        </div>
        
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Appointment
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 rounded-lg text-blue-400"><Clock className="w-6 h-6" /></div>
          <div>
            <p className="text-sm font-medium text-slate-400">Scheduled Today</p>
            <p className="text-2xl font-bold text-white">{stats.scheduled}</p>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 rounded-lg text-emerald-400"><CheckCircle className="w-6 h-6" /></div>
          <div>
            <p className="text-sm font-medium text-slate-400">Completed</p>
            <p className="text-2xl font-bold text-white">{stats.completed}</p>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-4">
          <div className="p-3 bg-red-500/10 rounded-lg text-red-400"><XCircle className="w-6 h-6" /></div>
          <div>
            <p className="text-sm font-medium text-slate-400">No-Shows</p>
            <p className="text-2xl font-bold text-white">{stats.noShows}</p>
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-4">
          <div className="p-3 bg-purple-500/10 rounded-lg text-purple-400"><CalendarDays className="w-6 h-6" /></div>
          <div>
            <p className="text-sm font-medium text-slate-400">Upcoming This Week</p>
            <p className="text-2xl font-bold text-white">{stats.upcoming}</p>
          </div>
        </div>
      </div>

      {/* View Toggle */}
      <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-lg w-fit">
        <button
          onClick={() => setView('list')}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${view === 'list' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-300'}`}
        >
          <ListIcon className="w-4 h-4" />
          List
        </button>
        <button
          onClick={() => setView('calendar')}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${view === 'calendar' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-300'}`}
        >
          <CalendarIcon className="w-4 h-4" />
          Calendar
        </button>
        <button
          onClick={() => setView('settings')}
          className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${view === 'settings' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-300'}`}
        >
          <span className="w-4 h-4 flex items-center justify-center">⚙️</span>
          Settings
        </button>
      </div>

      {/* Main Content */}
      <div className="min-h-[400px]">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          view === 'list' ? (
            <AppointmentList
              appointments={appointments}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
            />
          ) : view === 'calendar' ? (
            <AppointmentCalendar appointments={appointments} />
          ) : (
            <ReminderSettings />
          )
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <AppointmentForm 
          onClose={() => setShowForm(false)} 
          onSuccess={() => {
            setShowForm(false);
            fetchData();
          }} 
        />
      )}
    </div>
  );
}
