import 'dotenv/config';
import { Job } from 'bullmq';
import { getWorker } from '../lib/queue';
import { redisClient } from '../lib/redis';
import { runSiteCheck } from '../jobs/site-check.job';
import { env } from '../config/env';

interface CheckJobData {
  siteId: string;
}

console.log('Starting Uptime Worker...');

const workerConcurrency = env.WORKER_CONCURRENCY || 10;

// Initialize the worker using the factory from queue.ts
const worker = getWorker(async (job: Job<CheckJobData>) => {
  const { siteId } = job.data;
  console.log(`Processing uptime check for site ${siteId}...`);
  return await runSiteCheck(siteId);
}, workerConcurrency);

worker.on('completed', (job: Job, returnvalue: any) => {
  console.log(`Job ${job.id} (Site ${job.data.siteId}) completed with status: ${returnvalue?.status}`);
});

worker.on('failed', (job: Job | undefined, err: Error) => {
  console.error(`Job ${job?.id} (Site ${job?.data.siteId}) failed:`, err.message);
});

worker.on('error', (err: Error) => {
  console.error('Worker error:', err);
});

// Graceful shutdown handling
let isShuttingDown = false;

const handleShutdown = async (signal: string) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`${signal} received. Shutting down worker gracefully...`);
  
  try {
    // Wait for current jobs to finish
    await worker.close();
    console.log('Worker closed gracefully.');
    
    // Close redis connection
    redisClient.quit();
    console.log('Redis connection closed.');
    
    process.exit(0);
  } catch (err) {
    console.error('Error during shutdown:', err);
    process.exit(1);
  }
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

console.log(`Uptime worker initialized with concurrency ${workerConcurrency}`);
