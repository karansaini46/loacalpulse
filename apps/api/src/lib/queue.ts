import { Queue, Worker, Processor } from 'bullmq';
import { redisClient } from './redis';

const UPTIME_QUEUE_NAME = 'uptime-checks';
const ANALYTICS_QUEUE_NAME = 'analytics-events';
const SERP_QUEUE_NAME = 'serp-checks';
const REMINDERS_QUEUE_NAME = 'appointment-reminders';

/**
 * Shared BullMQ queue instance for uptime checks using the centralized redisClient.
 */
export const uptimeQueue = new Queue(UPTIME_QUEUE_NAME, {
  // @ts-expect-error - ioredis type mismatch between bullmq and ioredis packages
  connection: redisClient,
  defaultJobOptions: {
    removeOnComplete: { age: 86400 }, // Keep completed jobs for 24 hours
    removeOnFail: { age: 259200 }, // Keep failed jobs for 72 hours
  },
});

/**
 * Shared BullMQ queue instance for analytics events.
 */
export const analyticsQueue = new Queue(ANALYTICS_QUEUE_NAME, {
  // @ts-expect-error - ioredis type mismatch between bullmq and ioredis packages
  connection: redisClient,
  defaultJobOptions: {
    removeOnComplete: { age: 3600 }, // Keep completed jobs for 1 hour to save memory
    removeOnFail: { age: 86400 }, // Keep failed jobs for 24 hours
  },
});

/**
 * Shared BullMQ queue instance for SERP ranking checks.
 */
export const serpQueue = new Queue(SERP_QUEUE_NAME, {
  // @ts-expect-error - ioredis type mismatch between bullmq and ioredis packages
  connection: redisClient,
  defaultJobOptions: {
    removeOnComplete: { age: 86400 },
    removeOnFail: { age: 259200 },
  },
});

/**
 * Shared BullMQ queue instance for appointment reminders.
 */
export const remindersQueue = new Queue(REMINDERS_QUEUE_NAME, {
  // @ts-expect-error - ioredis type mismatch between bullmq and ioredis packages
  connection: redisClient,
  defaultJobOptions: {
    removeOnComplete: { age: 86400 },
    removeOnFail: { age: 259200 },
  },
});

/**
 * Factory function to create a new Worker for the uptime-checks queue.
 */
export function getWorker(processor: Processor, concurrency: number = 10): Worker {
  return new Worker(UPTIME_QUEUE_NAME, processor, {
    // @ts-expect-error - ioredis type mismatch between bullmq and ioredis packages
    connection: redisClient,
    concurrency,
  });
}

/**
 * Factory function to create a new Worker for the analytics-events queue.
 */
export function getAnalyticsWorker(processor: Processor, options = {}): Worker {
  return new Worker(ANALYTICS_QUEUE_NAME, processor, {
    // @ts-expect-error - ioredis type mismatch between bullmq and ioredis packages
    connection: redisClient,
    ...options,
  });
}

/**
 * Enqueue an immediate one-off uptime check for a site.
 */
export async function addImmediateCheck(siteId: string): Promise<void> {
  await uptimeQueue.add('check', { siteId }, {
    jobId: `immediate-${siteId}-${Date.now()}`,
  });
}

/**
 * Enqueue an immediate one-off rank check for a keyword.
 */
export async function addImmediateRankCheck(keywordId: string, priority: number = 1): Promise<void> {
  await serpQueue.add('rank-check', { keywordId }, {
    jobId: `immediate-rank-${keywordId}-${Date.now()}`,
    priority,
  });
}

/**
 * Set up a repeatable uptime check job for a site.
 */
export async function addRepeatableCheck(siteId: string, intervalMs: number): Promise<void> {
  await uptimeQueue.add('check', { siteId }, {
    repeat: {
      every: intervalMs,
    },
    jobId: `site-check:${siteId}`,
  });
}

/**
 * Remove the repeatable job for a site.
 */
export async function removeRepeatableCheck(siteId: string): Promise<void> {
  const repeatableJobs = await uptimeQueue.getRepeatableJobs();
  for (const job of repeatableJobs) {
    if (job.id === `site-check:${siteId}`) {
      await uptimeQueue.removeRepeatableByKey(job.key);
    }
  }
}

/**
 * Factory function to create a new Worker for the serp-checks queue.
 */
export function getSerpWorker(processor: Processor, concurrency: number = 5): Worker {
  return new Worker(SERP_QUEUE_NAME, processor, {
    // @ts-expect-error - ioredis type mismatch between bullmq and ioredis packages
    connection: redisClient,
    concurrency,
  });
}

const REVIEW_QUEUE_NAME = 'review-sync-queue';

export const reviewQueue = new Queue(REVIEW_QUEUE_NAME, {
  // @ts-expect-error - ioredis type mismatch between bullmq and ioredis packages
  connection: redisClient,
  defaultJobOptions: {
    removeOnComplete: { age: 86400 },
    removeOnFail: { age: 259200 },
  },
});

export async function addRepeatableReviewCheck(businessId: string, intervalMs: number): Promise<void> {
  await reviewQueue.add('sync-reviews', { businessId }, {
    repeat: {
      every: intervalMs,
    },
    jobId: `review-sync:${businessId}`,
  });
}

export async function removeRepeatableReviewCheck(businessId: string): Promise<void> {
  const repeatableJobs = await reviewQueue.getRepeatableJobs();
  for (const job of repeatableJobs) {
    if (job.id === `review-sync:${businessId}`) {
      await reviewQueue.removeRepeatableByKey(job.key);
    }
  }
}

