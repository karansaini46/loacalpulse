import React, { useMemo } from 'react';
import { AppointmentStatus } from '@localpulse/shared';

interface Appointment {
  id: string;
  client_name: string;
  service_name: string;
  appointment_at: string;
  duration_minutes: number;
  status: string;
}

interface AppointmentCalendarProps {
  appointments: Appointment[];
  currentDate?: Date;
}

const statusColors: Record<string, string> = {
  scheduled: 'bg-blue-500/20 text-blue-200 border-blue-500/50',
  completed: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/50',
  no_show: 'bg-red-500/20 text-red-200 border-red-500/50',
  cancelled: 'bg-slate-500/20 text-slate-300 border-slate-500/50',
};

export function AppointmentCalendar({ appointments, currentDate = new Date() }: AppointmentCalendarProps) {
  // Generate days for the current week
  const weekDays = useMemo(() => {
    const days = [];
    const startOfWeek = new Date(currentDate);
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay()); // Start on Sunday
    
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      days.push(day);
    }
    return days;
  }, [currentDate]);

  // Hours to display (e.g., 8 AM to 6 PM)
  const hours = Array.from({ length: 11 }, (_, i) => i + 8);

  const getAppointmentsForDayAndHour = (day: Date, hour: number) => {
    return appointments.filter(appt => {
      const apptDate = new Date(appt.appointment_at);
      return apptDate.getFullYear() === day.getFullYear() &&
             apptDate.getMonth() === day.getMonth() &&
             apptDate.getDate() === day.getDate() &&
             apptDate.getHours() === hour;
    });
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden overflow-x-auto">
      <div className="min-w-[800px]">
        {/* Calendar Header */}
        <div className="grid grid-cols-8 border-b border-slate-800 bg-slate-950/50">
          <div className="p-3 border-r border-slate-800 flex items-center justify-center text-sm font-medium text-slate-400">
            Time
          </div>
          {weekDays.map((day, idx) => {
            const isToday = new Date().toDateString() === day.toDateString();
            return (
              <div key={idx} className={`p-3 border-r border-slate-800 last:border-r-0 text-center ${isToday ? 'bg-blue-500/5' : ''}`}>
                <div className={`text-sm font-semibold ${isToday ? 'text-blue-400' : 'text-slate-300'}`}>
                  {day.toLocaleDateString('en-US', { weekday: 'short' })}
                </div>
                <div className={`text-xs mt-1 ${isToday ? 'text-blue-300' : 'text-slate-500'}`}>
                  {day.getDate()} {day.toLocaleDateString('en-US', { month: 'short' })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Calendar Body */}
        <div className="relative">
          {hours.map((hour, idx) => (
            <div key={hour} className="grid grid-cols-8 border-b border-slate-800 last:border-b-0 min-h-[100px]">
              <div className="border-r border-slate-800 p-2 text-xs font-medium text-slate-500 flex items-start justify-center pt-3 bg-slate-950/20">
                {hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
              </div>
              
              {weekDays.map((day, dayIdx) => {
                const dayAppointments = getAppointmentsForDayAndHour(day, hour);
                const isToday = new Date().toDateString() === day.toDateString();
                
                return (
                  <div key={`${dayIdx}-${hour}`} className={`relative border-r border-slate-800 last:border-r-0 p-1 hover:bg-slate-800/30 transition-colors ${isToday ? 'bg-blue-500/5' : ''}`}>
                    {dayAppointments.map(appt => {
                      // Calculate height based on duration (1 hour = 100% height, roughly)
                      // This is a simplified block rendering
                      const startMin = new Date(appt.appointment_at).getMinutes();
                      const topOffset = (startMin / 60) * 100;
                      const heightPercent = (appt.duration_minutes / 60) * 100;
                      
                      return (
                        <div
                          key={appt.id}
                          className={`absolute w-[calc(100%-8px)] rounded-md border p-2 text-xs overflow-hidden ${statusColors[appt.status] || statusColors.scheduled}`}
                          style={{
                            top: `${topOffset}%`,
                            height: `${heightPercent}%`,
                            minHeight: '40px',
                            zIndex: 10
                          }}
                          title={`${appt.client_name} - ${appt.service_name} (${appt.duration_minutes}m)`}
                        >
                          <div className="font-semibold truncate">{appt.client_name}</div>
                          <div className="opacity-80 truncate">{appt.service_name}</div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
