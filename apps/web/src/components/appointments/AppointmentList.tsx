import React from 'react';
import { Clock, CheckCircle, XCircle, Trash2, Calendar, User, FileText } from 'lucide-react';
import { AppointmentStatus } from '@localpulse/shared';

interface Appointment {
  id: string;
  client_name: string;
  client_email: string;
  client_phone: string;
  service_name: string;
  appointment_at: string;
  duration_minutes: number;
  status: string;
  notes: string;
}

interface AppointmentListProps {
  appointments: Appointment[];
  onStatusChange: (id: string, status: AppointmentStatus) => void;
  onDelete: (id: string) => void;
}

const statusColors: Record<string, string> = {
  scheduled: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  completed: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  no_show: 'bg-red-500/10 text-red-400 border-red-500/20',
  cancelled: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
};

export function AppointmentList({ appointments, onStatusChange, onDelete }: AppointmentListProps) {
  // Group by date
  const grouped = appointments.reduce((acc, appt) => {
    const date = new Date(appt.appointment_at).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric'
    });
    if (!acc[date]) acc[date] = [];
    acc[date].push(appt);
    return acc;
  }, {} as Record<string, Appointment[]>);

  if (appointments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-slate-400 bg-slate-900/50 rounded-xl border border-slate-800">
        <Calendar className="w-12 h-12 mb-4 opacity-50" />
        <p className="text-lg font-medium">No appointments found</p>
        <p className="text-sm">Schedule an appointment to get started.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {Object.entries(grouped).map(([date, dayAppointments]) => (
        <div key={date} className="space-y-4">
          <h3 className="text-lg font-medium text-white pl-1 border-l-2 border-blue-500">{date}</h3>
          
          <div className="space-y-3">
            {dayAppointments.map((appt) => {
              const time = new Date(appt.appointment_at).toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
              });

              return (
                <div key={appt.id} className="group flex flex-col md:flex-row gap-4 p-4 bg-slate-900/80 border border-slate-800 rounded-xl hover:border-slate-700 transition-colors">
                  <div className="flex flex-col gap-1 min-w-[120px]">
                    <div className="flex items-center gap-1.5 text-blue-400 font-medium">
                      <Clock className="w-4 h-4" />
                      <span>{time}</span>
                    </div>
                    <span className="text-sm text-slate-500">{appt.duration_minutes} min</span>
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h4 className="text-white font-medium flex items-center gap-2">
                          {appt.client_name}
                          <span className={`px-2 py-0.5 text-xs rounded-full border ${statusColors[appt.status] || statusColors.scheduled}`}>
                            {appt.status.replace('_', '-').toUpperCase()}
                          </span>
                        </h4>
                        <div className="flex items-center gap-3 text-sm text-slate-400 mt-1">
                          <span className="flex items-center gap-1.5"><User className="w-3.5 h-3.5"/> {appt.service_name}</span>
                        </div>
                      </div>
                    </div>
                    {appt.notes && (
                      <div className="flex items-start gap-1.5 text-sm text-slate-500 bg-slate-950 p-2 rounded-lg">
                        <FileText className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <p>{appt.notes}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center md:items-start gap-2 justify-end opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                    {appt.status === AppointmentStatus.Scheduled && (
                      <>
                        <button
                          onClick={() => onStatusChange(appt.id, AppointmentStatus.Completed)}
                          className="p-2 text-emerald-400 hover:bg-emerald-400/10 rounded-lg transition-colors"
                          title="Mark Completed"
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => onStatusChange(appt.id, AppointmentStatus.NoShow)}
                          className="p-2 text-orange-400 hover:bg-orange-400/10 rounded-lg transition-colors"
                          title="Mark No-Show"
                        >
                          <XCircle className="w-5 h-5" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => onDelete(appt.id)}
                      className="p-2 text-red-400 hover:bg-red-400/10 rounded-lg transition-colors ml-2"
                      title="Delete Appointment"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
