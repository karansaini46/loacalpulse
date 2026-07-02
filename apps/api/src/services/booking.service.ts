import { supabaseAdmin } from '../lib/supabase';
import { AppError } from '../lib/errors';
import { appointmentService } from './appointment.service';
import { reminderService } from './reminder.service';
import { AppointmentStatus } from '@localpulse/shared';
import jwt from 'jsonwebtoken';
import { Resend } from 'resend';
import { env } from '../config/env';

const resend = new Resend(env.RESEND_API_KEY);

interface PublicOrgProfile {
  id: string;
  name: string;
  services: string[];
  businessHours: any;
  timezone: string;
}

interface TimeSlot {
  time: string; // ISO string
}

export const bookingService = {
  async getOrgPublicProfile(slug: string): Promise<PublicOrgProfile> {
    const { data: org, error } = await supabaseAdmin
      .from('organizations')
      .select('id, name, business_hours, timezone')
      .eq('slug', slug)
      .single();

    if (error || !org) {
      throw new AppError(404, 'NOT_FOUND', 'Organization not found');
    }

    // Get distinct services from past appointments for this org
    const { data: appointments, error: apptError } = await supabaseAdmin
      .from('appointments')
      .select('service_name')
      .eq('organization_id', org.id);

    let services: string[] = [];
    if (!apptError && appointments) {
      const uniqueServices = new Set(appointments.map(a => a.service_name));
      services = Array.from(uniqueServices);
    }
    
    // If no services found in past appointments, provide some defaults for testing
    if (services.length === 0) {
      services = ['Consultation', 'Follow-up', 'General Service'];
    }

    return {
      id: org.id,
      name: org.name,
      services,
      businessHours: org.business_hours || {
        monday: { start: '09:00', end: '18:00' },
        tuesday: { start: '09:00', end: '18:00' },
        wednesday: { start: '09:00', end: '18:00' },
        thursday: { start: '09:00', end: '18:00' },
        friday: { start: '09:00', end: '18:00' },
      },
      timezone: org.timezone || 'UTC',
    };
  },

  async getAvailableSlots(orgId: string, date: string): Promise<TimeSlot[]> {
    const { data: org, error } = await supabaseAdmin
      .from('organizations')
      .select('business_hours, timezone')
      .eq('id', orgId)
      .single();

    if (error || !org) throw new AppError(404, 'NOT_FOUND', 'Organization not found');

    const targetDate = new Date(date);
    const dayOfWeek = targetDate.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    
    const businessHours = org.business_hours || {
      monday: { start: '09:00', end: '18:00' },
      tuesday: { start: '09:00', end: '18:00' },
      wednesday: { start: '09:00', end: '18:00' },
      thursday: { start: '09:00', end: '18:00' },
      friday: { start: '09:00', end: '18:00' },
    };

    const todayHours = businessHours[dayOfWeek as keyof typeof businessHours];
    if (!todayHours || !todayHours.start || !todayHours.end) {
      return []; // No business hours for this day
    }

    // Generate slots
    const slots: TimeSlot[] = [];
    const [startHour, startMin] = todayHours.start.split(':').map(Number);
    const [endHour, endMin] = todayHours.end.split(':').map(Number);
    
    const startTime = new Date(targetDate);
    startTime.setHours(startHour, startMin, 0, 0);
    
    const endTime = new Date(targetDate);
    endTime.setHours(endHour, endMin, 0, 0);

    // Fetch existing appointments for the date
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const { data: existingAppts } = await supabaseAdmin
      .from('appointments')
      .select('appointment_at, duration_minutes, status')
      .eq('organization_id', orgId)
      .gte('appointment_at', startOfDay.toISOString())
      .lte('appointment_at', endOfDay.toISOString())
      .neq('status', AppointmentStatus.Cancelled);

    const slotDurationMs = 30 * 60 * 1000; // 30 mins
    let currentSlot = new Date(startTime);

    while (currentSlot.getTime() + slotDurationMs <= endTime.getTime()) {
      const slotEnd = new Date(currentSlot.getTime() + slotDurationMs);
      let isConflict = false;

      if (existingAppts) {
        for (const appt of existingAppts) {
          const apptStart = new Date(appt.appointment_at).getTime();
          const apptEnd = apptStart + (appt.duration_minutes * 60 * 1000);
          
          // Check overlap
          if (currentSlot.getTime() < apptEnd && slotEnd.getTime() > apptStart) {
            isConflict = true;
            break;
          }
        }
      }

      // Also don't allow booking in the past
      if (!isConflict && currentSlot.getTime() > Date.now()) {
        slots.push({ time: currentSlot.toISOString() });
      }

      currentSlot = new Date(currentSlot.getTime() + slotDurationMs);
    }

    return slots;
  },

  async createBooking(orgId: string, data: any): Promise<{ appointment: any; cancelToken: string }> {
    // 1. Create appointment using appointmentService
    const appointment = await appointmentService.createAppointment(orgId, {
      clientName: data.clientName,
      clientEmail: data.clientEmail,
      clientPhone: data.clientPhone,
      serviceName: data.serviceName,
      appointmentAt: data.appointmentAt,
      durationMinutes: 30, // Default to 30 mins, or accept from data
      notes: data.notes,
    });

    // 2. Generate cancel token
    const cancelToken = jwt.sign(
      { appointmentId: appointment.id, action: 'cancel' },
      env.LOCALPULSE_CANCEL_SECRET,
      { expiresIn: '30d' }
    );

    // 3. Send booking confirmation email with cancel link
    if (data.clientEmail) {
      const cancelLink = `${env.FRONTEND_URL}/book/cancel?token=${cancelToken}`;
      await resend.emails.send({
        from: env.RESEND_FROM_EMAIL || 'appointments@localpulse.com',
        to: data.clientEmail,
        subject: `Your Appointment is Confirmed: ${data.serviceName}`,
        html: `
          <h2>Appointment Confirmed</h2>
          <p>Hi ${data.clientName},</p>
          <p>Your appointment for <strong>${data.serviceName}</strong> has been successfully scheduled.</p>
          <p><strong>Date & Time:</strong> ${new Date(data.appointmentAt).toLocaleString()}</p>
          <br/>
          <p>If you need to cancel this appointment, you can do so by clicking the link below:</p>
          <p><a href="${cancelLink}">Cancel Appointment</a></p>
          <br/>
          <p>Thank you!</p>
        `,
      });
    }

    return { appointment, cancelToken };
  },

  async cancelBooking(cancelToken: string): Promise<void> {
    try {
      const decoded = jwt.verify(cancelToken, env.LOCALPULSE_CANCEL_SECRET) as { appointmentId: string; action: string };
      
      if (decoded.action !== 'cancel') {
        throw new AppError(400, 'BAD_REQUEST', 'Invalid token action');
      }

      // Get appointment to find orgId
      const { data: appointment, error: fetchError } = await supabaseAdmin
        .from('appointments')
        .select('*')
        .eq('id', decoded.appointmentId)
        .single();

      if (fetchError || !appointment) {
        throw new AppError(404, 'NOT_FOUND', 'Appointment not found');
      }

      if (appointment.status === AppointmentStatus.Cancelled) {
        return; // Already cancelled
      }

      // Update status
      await appointmentService.updateAppointment(appointment.organization_id, appointment.id, {
        status: AppointmentStatus.Cancelled,
      });

      // Send cancellation confirmation
      if (appointment.client_email) {
        await resend.emails.send({
          from: env.RESEND_FROM_EMAIL || 'appointments@localpulse.com',
          to: appointment.client_email,
          subject: `Appointment Cancelled: ${appointment.service_name}`,
          html: `
            <h2>Appointment Cancelled</h2>
            <p>Hi ${appointment.client_name},</p>
            <p>Your appointment for <strong>${appointment.service_name}</strong> on ${new Date(appointment.appointment_at).toLocaleString()} has been cancelled.</p>
            <br/>
            <p>Thank you.</p>
          `,
        });
      }

    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired cancel token');
    }
  }
};
