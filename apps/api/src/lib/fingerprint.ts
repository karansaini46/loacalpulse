import crypto from 'crypto';

/**
 * Generates an anonymous, daily-rotating visitor ID.
 * This ensures that raw IPs are never stored while allowing 
 * for unique visitor counts on a given day.
 *
 * @param ip - The raw IP address
 * @param userAgent - The raw User Agent string
 * @returns A 16-character SHA-256 hash
 */
export function generateVisitorId(ip: string, userAgent: string): string {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const dataToHash = `${ip}|${userAgent}|${today}`;
  
  const hash = crypto
    .createHash('sha256')
    .update(dataToHash)
    .digest('hex');
    
  return hash.substring(0, 16);
}
