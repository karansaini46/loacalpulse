import { Router, Request, Response } from 'express';
import { supabase } from '../lib/supabase';
import { redisClient } from '../lib/redis';
import { analyticsQueue } from '../lib/queue';
import { generateVisitorId } from '../lib/fingerprint';
import { lookupCountry } from '../lib/geoip';

const router = Router();

// Simple bot filter regex
const BOT_USER_AGENTS = /bot|crawler|spider|crawling|slurp|facebookexternalhit|whatsapp|google|bing|yandex|duckduckgo|teoma|ahrefs|mj12/i;

async function collectHandler(req: Request, res: Response) {
  // 1. CORS & Response setup - always 204 silent success
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  // 2. Extract payload
  const payload = req.method === 'POST' ? req.body : req.query;
  const token = payload.token as string;
  const ip = req.ip || req.socket.remoteAddress || '';
  const userAgent = req.headers['user-agent'] || '';

  // 3. Bot filter - silent fail
  if (BOT_USER_AGENTS.test(userAgent)) {
    return res.status(204).end();
  }

  // 4. Rate limiting - sliding window using simple Redis INCR
  if (ip) {
    const rateKey = `rate:${ip}`;
    try {
      const current = await redisClient.incr(rateKey);
      if (current === 1) {
        // Set expiry on first increment (60 seconds)
        await redisClient.expire(rateKey, 60);
      }
      if (current > 200) {
        // Rate limited - silent fail
        return res.status(204).end();
      }
    } catch (error) {
      // Ignore redis errors on hot path to not drop events if rate limiting fails
      console.warn('Rate limiting failed:', error);
    }
  }

  // Early return for client - do not await further processing
  res.status(204).end();

  // 5. Async processing (token validation & enqueueing)
  if (!token) {
    return; // Silent fail
  }

  try {
    // Validate token against sites table
    const { data: site, error } = await supabase
      .from('sites')
      .select('id')
      .eq('analytics_token', token)
      .single();

    if (error || !site) {
      return; // Silent fail if token invalid
    }

    const siteId = site.id;
    const visitorId = generateVisitorId(ip, userAgent);
    
    // Background geoip lookup (doesn't block the initial return as we are already async here)
    const country = await lookupCountry(ip);

    // Enqueue to BullMQ
    const eventPayload = {
      siteId,
      visitorId,
      page_url: payload.page_url,
      referrer: payload.referrer,
      utm_source: payload.utm_source,
      utm_medium: payload.utm_medium,
      utm_campaign: payload.utm_campaign,
      device_type: payload.device_type,
      country,
      browser: userAgent, // the worker can parse the UA or we store raw
      session_id: payload.session_id,
      timestamp: payload.ts || new Date().toISOString(),
    };

    await analyticsQueue.add('track-event', eventPayload, {
      removeOnComplete: true,
      removeOnFail: { count: 100 },
    });
  } catch (error) {
    console.error('Error processing analytics event:', error);
  }
}

router.get('/', collectHandler);
router.post('/', collectHandler);

export const collectRouter = router;
