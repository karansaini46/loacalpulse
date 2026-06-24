import 'dotenv/config';
import { Job } from 'bullmq';
import { getSerpWorker, serpQueue } from '../lib/queue';
import { redisClient } from '../lib/redis';
import { checkKeywordRank } from '../jobs/rank-check.job';
import { env } from '../config/env';
import { RateLimitError, CreditError } from '../lib/serpapi';
import { Resend } from 'resend';
import { supabaseAdmin } from '../lib/supabase';

interface RankCheckJobData {
  keywordId?: string;
  scheduledAt?: string;
}

console.log('Starting SERP Worker...');

const workerConcurrency = 5; // strictly limited to 5

// Schedule Daily Checks logic
export async function scheduleDailyChecks(): Promise<void> {
  console.log('Scheduling daily SERP checks...');
  const { data: keywords, error } = await supabaseAdmin
    .from('keywords')
    .select('id')
    .eq('is_active', true);

  if (error) {
    console.error('Failed to fetch active keywords for daily check scheduling:', error);
    return;
  }

  if (!keywords || keywords.length === 0) {
    console.log('No active keywords found to schedule.');
    return;
  }

  const totalKeywords = keywords.length;
  // 3-hour window = 3 * 60 * 60 * 1000 = 10800000 ms
  const timeWindowMs = 3 * 60 * 60 * 1000;
  
  for (let i = 0; i < totalKeywords; i++) {
    const keywordId = keywords[i].id;
    const delay = Math.floor(i * (timeWindowMs / totalKeywords));
    const scheduledAt = new Date(Date.now() + delay).toISOString();
    
    await serpQueue.add('rank-check', { keywordId, scheduledAt }, {
      jobId: `daily-rank-${keywordId}-${Date.now()}`,
      delay
    });
  }
  console.log(`Scheduled ${totalKeywords} keyword checks spread over a 3-hour window.`);
}

const worker = getSerpWorker(async (job: Job<RankCheckJobData>) => {
  if (job.name === 'trigger-daily-schedule') {
    await scheduleDailyChecks();
    return { status: 'scheduled' };
  }
  
  if (job.name === 'rank-check' && job.data.keywordId) {
    console.log(`Processing SERP check for keyword ${job.data.keywordId}...`);
    await checkKeywordRank(job.data.keywordId);
    return { status: 'checked' };
  }
  
  throw new Error(`Unknown job name: ${job.name}`);
}, workerConcurrency);

worker.on('completed', (job: Job, returnvalue: any) => {
  if (job.name === 'rank-check') {
    console.log(`Job ${job.id} (Keyword ${job.data.keywordId}) completed successfully.`);
  } else {
    console.log(`Job ${job.id} (${job.name}) completed.`);
  }
});

worker.on('failed', async (job: Job<RankCheckJobData> | undefined, err: Error) => {
  if (!job) return;
  console.error(`Job ${job.id} (${job.name}) failed:`, err.message);

  if (job.name === 'rank-check') {
    if (err.name === 'RateLimitError' || err instanceof RateLimitError) {
      console.warn(`Rate limit hit, delaying job ${job.id} by 60s`);
      await job.moveToDelayed(Date.now() + 60000, job.token!);
    } else if (err.name === 'CreditError' || err instanceof CreditError) {
      console.error('SERP API Credit Error! Pausing queue and alerting admin.');
      await serpQueue.pause();
      
      // Alert Admin
      try {
        const resend = new Resend(env.RESEND_API_KEY);
        const adminEmail = env.RESEND_FROM_EMAIL;
        await resend.emails.send({
          from: `LocalPulse System <${env.RESEND_FROM_EMAIL}>`,
          to: adminEmail,
          subject: 'URGENT: SerpAPI Credit Depleted',
          html: `<p>The SerpAPI credit limit has been reached.</p><p>Queue has been paused. Please top up credits and resume the queue.</p><p>Error details: ${err.message}</p>`
        });
        console.log('Admin alert email sent.');
      } catch (emailErr) {
        console.error('Failed to send admin alert email:', emailErr);
      }
    }
  }
});

worker.on('error', (err: Error) => {
  console.error('SERP Worker error:', err);
});

// Setup repeatable job to trigger the schedule function every day at 3am UTC
export async function setupDailyCron() {
  await serpQueue.add('trigger-daily-schedule', {}, {
    repeat: {
      pattern: '0 3 * * *'
    },
    jobId: 'daily-serp-scheduler'
  });
}

// Start the cron on worker init
setupDailyCron().catch(console.error);

// Run an initial scheduling pass at startup
scheduleDailyChecks().catch(console.error);

// Graceful shutdown handling
let isShuttingDown = false;

const handleShutdown = async (signal: string) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`${signal} received. Shutting down SERP worker gracefully...`);
  
  try {
    await worker.close();
    console.log('SERP Worker closed gracefully.');
    
    redisClient.quit();
    console.log('Redis connection closed.');
    
    process.exit(0);
  } catch (err) {
    console.error('Error during SERP worker shutdown:', err);
    process.exit(1);
  }
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));

console.log(`SERP worker initialized with concurrency ${workerConcurrency}`);
