import { supabaseAdmin } from '../lib/supabase';
import { AppError } from '../lib/errors';
import { AppointmentStatus, PlanTier } from '@localpulse/shared';
import { reminderService } from './reminder.service';
import { Resend } from 'resend';
import { env } from '../config/env';
import { PLAN_LIMITS } from '../constants/plans';

const resend = new Resend(env.RESEND_API_KEY);

interface CreateAppointmentData {
  clientName: string;
  clientEmail: string;
  clientPhone?: string;
  serviceName: string;
  appointmentAt: string;
  durationMinutes: number;
  notes?: string;
}

interface UpdateAppointmentData extends Partial<CreateAppointmentData> {
  status?: AppointmentStatus;
}

export const appointmentService = {
  async createAppointment(orgId: string, data: CreateAppointmentData) {
    const appointmentDate = new Date(data.appointmentAt);
    if (appointmentDate.getTime() < Date.now()) {
      throw new AppError(400, 'BAD_REQUEST', 'Appointment date must be in the future');
    }

    // Check plan limits
    const { data: org } = await supabaseAdmin.from('organizations').select('plan_tier').eq('id', orgId).single();
    if (!org) throw new AppError(404, 'NOT_FOUND', 'Organization not found');

    const limit = PLAN_LIMITS[org.plan_tier as PlanTier].appointmentsPerMonth;
    if (limit !== -1) {
      // Check appointments this month
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);

      const { count } = await supabaseAdmin
        .from('appointments')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', orgId)
        .gte('created_at', startOfMonth.toISOString());

      if ((count || 0) >= limit) {
        throw new AppError(403, 'PLAN_LIMIT_REACHED', `Appointments per month limit of ${limit} reached`);
      }
    }

    // Insert appointment
    const { data: appointment, error } = await supabaseAdmin
      .from('appointments')
      .insert({
        organization_id: orgId,
        client_name: data.clientName,
        client_email: data.clientEmail,
        client_phone: data.clientPhone,
        service_name: data.serviceName,
        appointment_at: data.appointmentAt,
        duration_minutes: data.durationMinutes,
        notes: data.notes,
        status: AppointmentStatus.Scheduled,
      })
      .select('*')
      .single();

    if (error || !appointment) {
      throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to create appointment');
    }

    // Schedule reminder
    await reminderService.scheduleReminders(appointment, orgId);

    // Send confirmation email
    if (data.clientEmail) {
      await resend.emails.send({
        from: 'appointments@localpulse.com',
        to: data.clientEmail,
        subject: `Appointment Confirmation: ${data.serviceName}`,
        html: `
          <h2>Appointment Confirmed</h2>
          <p>Hi ${data.clientName},</p>
          <p>Your appointment for <strong>${data.serviceName}</strong> has been scheduled.</p>
          <p><strong>Date & Time:</strong> ${appointmentDate.toLocaleString()}</p>
          <p><strong>Duration:</strong> ${data.durationMinutes} minutes</p>
          ${data.notes ? `<p><strong>Notes:</strong> ${data.notes}</p>` : ''}
          <br/>
          <p>Thank you!</p>
        `,
      });
    }

    return appointment;
  },

  async getAppointments(orgId: string, filters: { date?: string; status?: string; upcoming?: string }) {
    let query = supabaseAdmin
      .from('appointments')
      .select('*')
      .eq('organization_id', orgId);

    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    if (filters.date) {
      const startOfDay = new Date(filters.date);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(filters.date);
      endOfDay.setUTCHours(23, 59, 59, 999);
      query = query.gte('appointment_at', startOfDay.toISOString()).lte('appointment_at', endOfDay.toISOString());
    } else if (filters.upcoming === 'true') {
      const now = new Date();
      query = query.gte('appointment_at', now.toISOString());
    } else {
      // Default: next 30 days
      const now = new Date();
      const next30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
      query = query.gte('appointment_at', now.toISOString()).lte('appointment_at', next30Days.toISOString());
    }

    query = query.order('appointment_at', { ascending: true });

    const { data, error } = await query;
    if (error) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to fetch appointments');

    return data;
  },

  async getAppointmentById(orgId: string, id: string) {
    const { data, error } = await supabaseAdmin
      .from('appointments')
      .select('*')
      .eq('organization_id', orgId)
      .eq('id', id)
      .single();

    if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Appointment not found');
    return data;
  },

  async updateAppointment(orgId: string, id: string, data: UpdateAppointmentData) {
    const existing = await this.getAppointmentById(orgId, id);

    const updatePayload: any = {};
    if (data.clientName !== undefined) updatePayload.client_name = data.clientName;
    if (data.clientEmail !== undefined) updatePayload.client_email = data.clientEmail;
    if (data.clientPhone !== undefined) updatePayload.client_phone = data.clientPhone;
    if (data.serviceName !== undefined) updatePayload.service_name = data.serviceName;
    if (data.appointmentAt !== undefined) updatePayload.appointment_at = data.appointmentAt;
    if (data.durationMinutes !== undefined) updatePayload.duration_minutes = data.durationMinutes;
    if (data.notes !== undefined) updatePayload.notes = data.notes;
    if (data.status !== undefined) updatePayload.status = data.status;

    const { data: updated, error } = await supabaseAdmin
      .from('appointments')
      .update(updatePayload)
      .eq('id', id)
      .eq('organization_id', orgId)
      .select('*')
      .single();

    if (error || !updated) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to update appointment');

    // Handle rescheduling reminders if date changed
    if (data.appointmentAt && data.appointmentAt !== existing.appointment_at) {
      await reminderService.scheduleReminders(updated, orgId);
    }

    // Trigger analytics if no-show
    if (data.status === AppointmentStatus.NoShow && existing.status !== AppointmentStatus.NoShow) {
      // In a real app we might insert into an analytics table or push to a queue
      console.log(`[Analytics] No-show recorded for appointment ${id} in org ${orgId}`);
    }

    return updated;
  },

  async deleteAppointment(orgId: string, id: string) {
    // Verify it exists in this org
    await this.getAppointmentById(orgId, id);

    await reminderService.cancel(id);

    const { error } = await supabaseAdmin
      .from('appointments')
      .delete()
      .eq('id', id)
      .eq('organization_id', orgId);

    if (error) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to delete appointment');
  },

  async getTodayStats(orgId: string) {
    const now = new Date();
    
    // Start of today
    const startOfToday = new Date(now);
    startOfToday.setUTCHours(0, 0, 0, 0);
    
    // End of today
    const endOfToday = new Date(now);
    endOfToday.setUTCHours(23, 59, 59, 999);

    // End of week
    const endOfWeek = new Date(now);
    endOfWeek.setUTCDate(endOfWeek.getUTCDate() + (7 - endOfWeek.getUTCDay()));
    endOfWeek.setUTCHours(23, 59, 59, 999);

    const { data: allAppointments, error } = await supabaseAdmin
      .from('appointments')
      .select('status, appointment_at')
      .eq('organization_id', orgId);

    if (error) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to fetch appointment stats');

    let scheduledToday = 0;
    let completedToday = 0;
    let noShowsToday = 0;
    let upcomingThisWeek = 0;

    for (const appt of allAppointments || []) {
      const time = new Date(appt.appointment_at).getTime();
      const isToday = time >= startOfToday.getTime() && time <= endOfToday.getTime();
      const isThisWeek = time > now.getTime() && time <= endOfWeek.getTime();

      if (isToday) {
        if (appt.status === AppointmentStatus.Scheduled) scheduledToday++;
        if (appt.status === AppointmentStatus.Completed) completedToday++;
        if (appt.status === AppointmentStatus.NoShow) noShowsToday++;
      }

      if (isThisWeek && appt.status === AppointmentStatus.Scheduled) {
        upcomingThisWeek++;
      }
    }

    return {
      scheduled: scheduledToday,
      completed: completedToday,
      noShows: noShowsToday,
      upcoming: upcomingThisWeek,
    };
  }
};
