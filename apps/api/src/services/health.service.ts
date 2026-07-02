import { supabaseAdmin } from '../lib/supabase';
import { redisClient } from '../lib/redis';
import { uptimeQueue } from '../lib/queue';

export interface HealthStatus {
  status: 'healthy' | 'degraded';
  version: string;
  services: {
    database: 'healthy' | 'error';
    redis: 'healthy' | 'error';
    queue: 'healthy' | 'error';
  };
  uptime: number;
  timestamp: string;
}

export class HealthService {
  public async getHealthStatus(): Promise<HealthStatus> {
    let database: 'healthy' | 'error' = 'healthy';
    let redis: 'healthy' | 'error' = 'healthy';
    let queue: 'healthy' | 'error' = 'healthy';
    
    // Database Check
    try {
      const { error } = await supabaseAdmin.from('organizations').select('id').limit(1);
      if (error) {
        database = 'error';
      }
    } catch (e) {
      database = 'error';
    }

    // Redis Check
    try {
      await redisClient.ping();
    } catch (e) {
      redis = 'error';
    }

    // Queue Check
    try {
      await uptimeQueue.getJobCounts();
    } catch (e) {
      queue = 'error';
    }

    const hasError = database === 'error' || redis === 'error' || queue === 'error';

    return {
      status: hasError ? 'degraded' : 'healthy',
      version: process.env.npm_package_version || '1.0.0',
      services: {
        database,
        redis,
        queue,
      },
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    };
  }
}
