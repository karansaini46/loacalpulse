import IORedis, { RedisOptions } from 'ioredis';
import { env } from '../config/env';

/**
 * Common Redis configuration with exponential backoff strategy (up to 30s)
 */
const redisConfig: RedisOptions = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy(times) {
    // Exponential backoff with a max of 30 seconds
    const delay = Math.min(times * 50, 30000);
    return delay;
  },
};

/**
 * Shared Redis client for general caching, state, and BullMQ worker data
 */
export const redisClient = new IORedis(redisConfig);

redisClient.on('error', (err) => {
  console.error('Redis Client Error:', err.message);
});

redisClient.on('connect', () => {
  console.log('Redis Client Connected');
});

/**
 * Dedicated Redis client for pub/sub (subscribing to events)
 * Note: A Redis connection in subscriber mode cannot issue general commands,
 * so we need a separate connection for this.
 */
export const redisPublisher = new IORedis(redisConfig);

redisPublisher.on('error', (err) => {
  console.error('Redis Publisher Error:', err.message);
});

redisPublisher.on('connect', () => {
  console.log('Redis Publisher Connected');
});

/**
 * Dedicated Redis client for pub/sub (subscribing to events)
 * Note: A Redis connection in subscriber mode cannot issue general commands.
 */
export const redisSubscriber = new IORedis(redisConfig);

redisSubscriber.on('error', (err) => {
  console.error('Redis Subscriber Error:', err.message);
});

redisSubscriber.on('connect', () => {
  console.log('Redis Subscriber Connected');
});

/**
 * Compatibility export for existing codebase using `getRedis()`
 */
export function getRedis(): IORedis {
  return redisClient;
}
