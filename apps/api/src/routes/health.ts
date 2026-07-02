import { Router, Request, Response, NextFunction } from 'express';
import { HealthService, HealthStatus } from '../services/health.service';

const router = Router();
const healthService = new HealthService();

router.get('/', async (req: Request, res: Response<HealthStatus | { message: string }>, next: NextFunction) => {
  try {
    const data = await healthService.getHealthStatus();
    
    // Return 500 only if DB is completely down
    if (data.services.database === 'error') {
      res.status(500).json(data);
      return;
    }
    
    res.status(200).json(data);
  } catch (error: unknown) {
    next(error);
  }
});

export { router as healthRouter };
