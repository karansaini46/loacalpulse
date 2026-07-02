import { z } from 'zod';
import { AppointmentStatus } from '@localpulse/shared';

// E.164 Regex for basic phone validation (optional, can be empty or match +[1-9]\d{1,14})
const phoneRegex = /^\+[1-9]\d{1,14}$/;

export const createAppointmentSchema = z.object({
  clientName: z.string().min(1, 'Client name is required').max(100, 'Client name too long'),
  clientEmail: z.string().email('Invalid email address'),
  clientPhone: z.string().regex(phoneRegex, 'Invalid phone format (must be E.164)').optional().or(z.literal('')),
  serviceName: z.string().min(1, 'Service name is required').max(100, 'Service name too long'),
  appointmentAt: z.string().datetime({ message: 'Invalid datetime, must be UTC ISO 8601' }),
  durationMinutes: z.number().int().min(15).max(480),
  notes: z.string().max(500, 'Notes too long').optional(),
});

export const updateAppointmentSchema = createAppointmentSchema.partial().extend({
  status: z.nativeEnum(AppointmentStatus).optional(),
});
