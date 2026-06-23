export class HealthService {
  public async getHealthStatus(): Promise<{ status: string; uptime: number }> {
    return {
      status: 'ok',
      uptime: process.uptime(),
    };
  }
}
