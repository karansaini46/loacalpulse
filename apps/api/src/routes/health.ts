import { Router, Request, Response, NextFunction } from 'express';
import { HealthService } from '../services/health.service';
import { ApiResponse } from '@localpulse/shared';

const router = Router();
const healthService = new HealthService();

router.get('/', async (req: Request, res: Response<ApiResponse<{ status: string; uptime: number }>>, next: NextFunction) => {
  try {
    const data = await healthService.getHealthStatus();
    res.status(200).json({
      success: true,
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (error: unknown) {
    next(error);
  }
});

export { router as healthRouter };
