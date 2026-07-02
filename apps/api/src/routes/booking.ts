import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { bookingService } from '../services/booking.service';

const router = Router();

const createBookingSchema = z.object({
  clientName: z.string().min(1),
  clientEmail: z.string().email(),
  clientPhone: z.string().optional(),
  serviceName: z.string().min(1),
  appointmentAt: z.string().datetime(),
  notes: z.string().optional(),
});

const cancelBookingSchema = z.object({
  cancelToken: z.string().min(1),
});

router.get('/:orgSlug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const profile = await bookingService.getOrgPublicProfile(req.params.orgSlug);
    res.json(profile);
  } catch (error) {
    next(error);
  }
});

router.get('/:orgSlug/slots', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { date } = req.query;
    if (!date || typeof date !== 'string') {
      return res.status(400).json({ error: 'date query parameter is required (YYYY-MM-DD)' });
    }

    const profile = await bookingService.getOrgPublicProfile(req.params.orgSlug);
    const slots = await bookingService.getAvailableSlots(profile.id, date);
    res.json(slots);
  } catch (error) {
    next(error);
  }
});

router.post('/:orgSlug', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = createBookingSchema.parse(req.body);
    const profile = await bookingService.getOrgPublicProfile(req.params.orgSlug);
    
    const result = await bookingService.createBooking(profile.id, data);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/:orgSlug/cancel', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { cancelToken } = cancelBookingSchema.parse(req.body);
    // :orgSlug is ignored for cancel, because the token identifies everything, 
    // but the route is under /book/:orgSlug/cancel for RESTful reasons.
    await bookingService.cancelBooking(cancelToken);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
