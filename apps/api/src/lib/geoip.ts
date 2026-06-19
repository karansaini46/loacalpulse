import { redisClient } from './redis';

const CACHE_TTL_SECONDS = 86400; // 24 hours

/**
 * Looks up the country code for an IP address using ip-api.com.
 * Caches the result in Redis.
 *
 * @param ip The IP address to look up
 * @returns The 2-letter country code, or 'XX' if lookup fails or for private IPs
 */
export async function lookupCountry(ip: string): Promise<string> {
  if (!ip) return 'XX';

  // Quick check for private/local IPs
  if (
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip.startsWith('10.') ||
    ip.startsWith('192.168.') ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(ip) ||
    ip.startsWith('fc00:') ||
    ip.startsWith('fe80:')
  ) {
    return 'XX';
  }

  const cacheKey = `geoip:${ip}`;

  try {
    const cached = await redisClient.get(cacheKey);
    if (cached) {
      return cached;
    }

    const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,countryCode`);
    if (!response.ok) {
      return 'XX';
    }

    const data = await response.json();
    if (data.status === 'success' && data.countryCode) {
      const countryCode = data.countryCode;
      await redisClient.setex(cacheKey, CACHE_TTL_SECONDS, countryCode);
      return countryCode;
    }

    return 'XX';
  } catch (error) {
    // Never throw, just return 'XX' on failure (e.g. network error)
    return 'XX';
  }
}
