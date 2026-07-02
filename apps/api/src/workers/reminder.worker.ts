import { Worker, Job } from 'bullmq';
import { redisClient } from '../lib/redis';
import { supabaseAdmin } from '../lib/supabase';
import { reminderService } from '../services/reminder.service';
import { AppointmentStatus } from '@localpulse/shared';
import twilio from 'twilio';
import { Resend } from 'resend';
import { env } from '../config/env';

const resend = new Resend(env.RESEND_API_KEY);

let twilioClient: twilio.Twilio | null = null;
if (env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN) {
  twilioClient = twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);
}

const processTemplate = (template: string, vars: Record<string, string>) => {
  let processed = template;
  for (const [key, value] of Object.entries(vars)) {
    processed = processed.replace(new RegExp(`{${key}}`, 'g'), value || '');
  }
  return processed;
};

const getTimeFromNow = (date: Date) => {
  const diffMs = date.getTime() - Date.now();
  if (diffMs < 0) return 'in the past';
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  if (diffHours >= 24) return `in ${Math.round(diffHours / 24)} days`;
  return `in ${diffHours} hours`;
};

export const initializeReminderWorker = async () => {
  const worker = new Worker(
    'appointment-reminders',
    async (job: Job) => {
      const { reminderId, appointmentId, orgId } = job.data;

      // 1. Fetch reminder, appointment, and organization
      const { data: reminder, error: reminderErr } = await supabaseAdmin
        .from('reminders')
        .select('*')
        .eq('id', reminderId)
        .single();

      if (reminderErr || !reminder) throw new Error('Reminder not found');
      if (reminder.status !== 'pending') return; // Already processed or cancelled

      const { data: appointment, error: apptErr } = await supabaseAdmin
        .from('appointments')
        .select('*')
        .eq('id', appointmentId)
        .single();

      if (apptErr || !appointment) throw new Error('Appointment not found');

      // 2. Check appointment status
      if (appointment.status === AppointmentStatus.Cancelled || appointment.status === AppointmentStatus.Completed) {
        await supabaseAdmin.from('reminders').update({ status: 'skipped' }).eq('id', reminderId);
        return;
      }

      const { data: org, error: orgErr } = await supabaseAdmin
        .from('organizations')
        .select('name')
        .eq('id', orgId)
        .single();

      if (orgErr || !org) throw new Error('Organization not found');

      const settings = await reminderService.getReminderSettings(orgId);

      // 3. Build messages
      const vars = {
        clientName: appointment.client_name,
        serviceName: appointment.service_name,
        timeFromNow: getTimeFromNow(new Date(appointment.appointment_at)),
        businessName: org.name
      };

      const smsText = processTemplate(settings.smsTemplate, vars);
      const emailHtml = processTemplate(settings.emailTemplate, vars);

      // 4. Send channels
      let sentSomething = false;
      const errors = [];

      if (settings.smsEnabled && appointment.client_phone) {
        if (!twilioClient) {
          errors.push('Twilio client not configured');
        } else {
          try {
            await twilioClient.messages.create({
              body: smsText.substring(0, 160), // Max 160 chars
              to: appointment.client_phone,
              from: env.TWILIO_FROM_NUMBER
            });
            sentSomething = true;
          } catch (err: any) {
            console.error(`Twilio Error [Reminder ${reminderId}]:`, err);
            errors.push(`SMS failed: ${err.message}`);
          }
        }
      }

      if (settings.emailEnabled && appointment.client_email) {
        try {
          await resend.emails.send({
            from: 'reminders@localpulse.com', // Would normally use verified domain from org settings
            to: appointment.client_email,
            subject: `Reminder: Your ${appointment.service_name} appointment ${vars.timeFromNow}`,
            html: emailHtml
          });
          sentSomething = true;
        } catch (err: any) {
          console.error(`Resend Error [Reminder ${reminderId}]:`, err);
          errors.push(`Email failed: ${err.message}`);
        }
      }

      // If at least one send attempt failed completely (and wasn't skipped due to missing phone/email config)
      // we might want to throw to trigger a retry.
      if (errors.length > 0) {
        throw new Error(errors.join(', '));
      }

      // 5. Update status
      if (sentSomething) {
        await supabaseAdmin
          .from('reminders')
          .update({
            status: 'sent',
            sent_at: new Date().toISOString(),
            message_body: 'Sent successfully'
          })
          .eq('id', reminderId);
      } else {
        // Nothing was sent (e.g. no phone/email provided)
        await supabaseAdmin.from('reminders').update({ status: 'skipped' }).eq('id', reminderId);
      }
    },
    {
      // @ts-expect-error
      connection: redisClient,
      concurrency: 5
    }
  );

  worker.on('failed', async (job, err) => {
    console.error(`Job ${job?.id} failed:`, err);
    
    // Check if max retries reached (assume 3 retries as configured in add)
    // BullMQ job.attemptsMade gives how many attempts have occurred.
    // If it's equal to job.opts.attempts, it means all retries are exhausted.
    if (job && job.opts.attempts && job.attemptsMade >= job.opts.attempts) {
      if (job.data && job.data.reminderId) {
        await supabaseAdmin
          .from('reminders')
          .update({ status: 'failed' })
          .eq('id', job.data.reminderId);
        
        console.error(`Reminder ${job.data.reminderId} failed permanently.`);
      }
    }
  });

  console.log('Reminder worker started');
  return worker;
};
