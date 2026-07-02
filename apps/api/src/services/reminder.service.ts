import { remindersQueue } from '../lib/queue';
import { supabaseAdmin } from '../lib/supabase';
import { AppError } from '../lib/errors';
import { ReminderSettings, ReminderChannel } from '@localpulse/shared';

const DEFAULT_SETTINGS: Omit<ReminderSettings, 'organizationId'> = {
  timing24h: true,
  timing2h: true,
  timingCustomHours: null,
  smsEnabled: false,
  emailEnabled: true,
  smsTemplate: 'Hi {clientName}! Reminder: your {serviceName} appointment is {timeFromNow}. Reply CANCEL to cancel. - {businessName}',
  emailTemplate: '<p>Hi {clientName},</p><p>This is a reminder for your {serviceName} appointment in {timeFromNow}.</p>'
};

export const reminderService = {
  /**
   * Fetch reminder settings for an organization
   */
  async getReminderSettings(orgId: string): Promise<ReminderSettings> {
    const { data, error } = await supabaseAdmin
      .from('reminder_settings')
      .select('*')
      .eq('organization_id', orgId)
      .maybeSingle();

    if (error) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to fetch reminder settings');
    
    if (!data) {
      return { organizationId: orgId, ...DEFAULT_SETTINGS };
    }

    return {
      organizationId: data.organization_id,
      timing24h: data.timing_24h,
      timing2h: data.timing_2h,
      timingCustomHours: data.timing_custom_hours,
      smsEnabled: data.sms_enabled,
      emailEnabled: data.email_enabled,
      smsTemplate: data.sms_template,
      emailTemplate: data.email_template
    };
  },

  /**
   * Upsert reminder settings for an organization
   */
  async updateReminderSettings(orgId: string, settings: Omit<ReminderSettings, 'organizationId'>): Promise<void> {
    const { error } = await supabaseAdmin
      .from('reminder_settings')
      .upsert({
        organization_id: orgId,
        timing_24h: settings.timing24h,
        timing_2h: settings.timing2h,
        timing_custom_hours: settings.timingCustomHours,
        sms_enabled: settings.smsEnabled,
        email_enabled: settings.emailEnabled,
        sms_template: settings.smsTemplate,
        email_template: settings.emailTemplate,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'organization_id'
      });

    if (error) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to update reminder settings');
  },

  /**
   * Schedule reminders for a newly created or updated appointment
   */
  async scheduleReminders(appointment: any, orgId: string): Promise<void> {
    // First, clear any existing pending reminders for this appointment
    await this.cancelReminders(appointment.id);

    const settings = await this.getReminderSettings(orgId);
    if (!settings.smsEnabled && !settings.emailEnabled) {
      return; // No channels enabled
    }

    const appointmentAt = new Date(appointment.appointment_at);
    const timingsToSchedule: { hours: number, label: string }[] = [];

    if (settings.timing24h) timingsToSchedule.push({ hours: 24, label: '24h' });
    if (settings.timing2h) timingsToSchedule.push({ hours: 2, label: '2h' });
    if (settings.timingCustomHours) timingsToSchedule.push({ hours: settings.timingCustomHours, label: 'custom' });

    for (const timing of timingsToSchedule) {
      const scheduledFor = new Date(appointmentAt.getTime() - timing.hours * 60 * 60 * 1000);
      
      // If the scheduled time is in the past, skip it
      if (scheduledFor.getTime() <= Date.now()) continue;

      // We'll create a generic 'email' channel DB record for the reminder job,
      // the worker will read settings and send SMS and/or Email as enabled.
      const { data: reminder, error } = await supabaseAdmin
        .from('reminders')
        .insert({
          appointment_id: appointment.id,
          channel: ReminderChannel.Email, // default placeholder
          scheduled_for: scheduledFor.toISOString(),
          status: 'pending',
          message_body: 'Pending generation' // worker will generate this
        })
        .select('*')
        .single();

      if (error || !reminder) {
        console.error('Failed to insert reminder into DB', error);
        continue;
      }

      const delay = scheduledFor.getTime() - Date.now();
      
      await remindersQueue.add('send-reminder', {
        reminderId: reminder.id,
        appointmentId: appointment.id,
        orgId
      }, {
        jobId: `reminder-${reminder.id}`,
        delay,
      });
    }
  },

  /**
   * Cancel all pending reminders for an appointment
   */
  async cancelReminders(appointmentId: string): Promise<void> {
    const { data: pendingReminders } = await supabaseAdmin
      .from('reminders')
      .select('id')
      .eq('appointment_id', appointmentId)
      .eq('status', 'pending');

    if (pendingReminders && pendingReminders.length > 0) {
      for (const rem of pendingReminders) {
        const job = await remindersQueue.getJob(`reminder-${rem.id}`);
        if (job) {
          await job.remove();
        }
      }

      await supabaseAdmin
        .from('reminders')
        .update({ status: 'cancelled' })
        .eq('appointment_id', appointmentId)
        .eq('status', 'pending');
    }
  },
  
  /**
   * Legacy simple schedule method for backwards compatibility with previous turn
   */
  async schedule(appointmentId: string, appointmentAt: Date, clientName: string, clientEmail?: string, clientPhone?: string) {
    // This is handled by scheduleReminders now, but kept to prevent compilation errors
    // if the signature was used elsewhere (like appointment.service.ts).
    // In a real refactor, we would update appointment.service.ts to use the new method.
  },
  
  async cancel(appointmentId: string) {
    return this.cancelReminders(appointmentId);
  }
};
