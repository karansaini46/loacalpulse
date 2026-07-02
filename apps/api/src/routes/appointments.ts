import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { appointmentService } from '../services/appointment.service';
import { createAppointmentSchema, updateAppointmentSchema } from '../schemas/appointment.schema';

export const appointmentsRouter = Router();

appointmentsRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const filters = {
      date: req.query.date as string,
      status: req.query.status as string,
      upcoming: req.query.upcoming as string,
    };
    const appointments = await appointmentService.getAppointments(req.user!.organization.id, filters);
    res.json({ success: true, data: appointments, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

appointmentsRouter.get('/stats/today', authenticate, async (req, res, next) => {
  try {
    const stats = await appointmentService.getTodayStats(req.user!.organization.id);
    res.json({ success: true, data: stats, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

appointmentsRouter.get('/:id', authenticate, async (req, res, next) => {
  try {
    const appointment = await appointmentService.getAppointmentById(req.user!.organization.id, req.params.id);
    res.json({ success: true, data: appointment, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

appointmentsRouter.post('/', authenticate, async (req, res, next) => {
  try {
    const data = createAppointmentSchema.parse(req.body);
    const appointment = await appointmentService.createAppointment(req.user!.organization.id, data);
    res.json({ success: true, data: appointment, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

appointmentsRouter.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const data = updateAppointmentSchema.parse(req.body);
    const appointment = await appointmentService.updateAppointment(req.user!.organization.id, req.params.id, data);
    res.json({ success: true, data: appointment, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

appointmentsRouter.delete('/:id', authenticate, async (req, res, next) => {
  try {
    await appointmentService.deleteAppointment(req.user!.organization.id, req.params.id);
    res.json({ success: true, data: null, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});
