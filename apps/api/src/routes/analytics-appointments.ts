import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/auth';
import { supabaseAdmin } from '../lib/supabase';
import { AppError } from '../lib/errors';
import { AppointmentStatus } from '@localpulse/shared';

const router = Router();

router.use(authenticate);

router.get('/analytics', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const orgId = req.user?.organization.id;
    if (!orgId) throw new AppError(401, 'UNAUTHORIZED', 'No organization context');

    const periodStr = req.query.period as string || '30d';
    const periodDays = parseInt(periodStr.replace('d', '')) || 30;
    
    // Average revenue per appointment - this could be read from org settings, but for now take it from query or default to 50
    const avgRevStr = req.query.avgRevenue as string || '50';
    const avgRevenue = parseFloat(avgRevStr);

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - periodDays);

    const { data: appointments, error } = await supabaseAdmin
      .from('appointments')
      .select('id, status, appointment_at, service_name')
      .eq('organization_id', orgId)
      .gte('appointment_at', startDate.toISOString())
      .lte('appointment_at', endDate.toISOString());

    if (error) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to fetch appointments');

    const totalAppointments = appointments.length;
    let noShows = 0;
    
    const trendMap = new Map<string, { date: string, noShows: number, total: number, rate: number }>();
    const serviceMap = new Map<string, { service: string, total: number, noShows: number, rate: number }>();

    // Initialize trend map
    for (let i = 0; i <= periodDays; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().split('T')[0];
      trendMap.set(dateStr, { date: dateStr, noShows: 0, total: 0, rate: 0 });
    }

    appointments.forEach(appt => {
      const isNoShow = appt.status === AppointmentStatus.NoShow;
      if (isNoShow) noShows++;

      const dateStr = new Date(appt.appointment_at).toISOString().split('T')[0];
      
      // Update trend
      if (trendMap.has(dateStr)) {
        const t = trendMap.get(dateStr)!;
        t.total++;
        if (isNoShow) t.noShows++;
        t.rate = t.total > 0 ? (t.noShows / t.total) * 100 : 0;
      }

      // Update service breakdown
      const svc = appt.service_name;
      if (!serviceMap.has(svc)) {
        serviceMap.set(svc, { service: svc, total: 0, noShows: 0, rate: 0 });
      }
      const s = serviceMap.get(svc)!;
      s.total++;
      if (isNoShow) s.noShows++;
      s.rate = s.total > 0 ? (s.noShows / s.total) * 100 : 0;
    });

    const noShowRate = totalAppointments > 0 ? (noShows / totalAppointments) * 100 : 0;
    const revenueImpact = noShows * avgRevenue;
    const trend = Array.from(trendMap.values()).sort((a, b) => a.date.localeCompare(b.date));
    const byService = Array.from(serviceMap.values()).sort((a, b) => b.rate - a.rate);

    res.json({
      noShowRate,
      totalAppointments,
      noShows,
      revenueImpact,
      trend,
      byService
    });
  } catch (error) {
    next(error);
  }
});

export default router;
