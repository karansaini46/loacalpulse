import { supabaseAdmin } from '../lib/supabase';
import { redisClient } from '../lib/redis';
import { env } from '../config/env';
import { Resend } from 'resend';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const resend = new Resend(env.RESEND_API_KEY);

interface Site {
  id: string;
  name: string;
  url: string;
  organization_id: string;
}

interface Incident {
  id: string;
  started_at: string;
  duration_seconds?: number | null;
  cause?: string | null;
}

interface AlertConfig {
  id: string;
  channel: 'email' | 'slack' | 'webhook';
  destination: string;
  module_type: string;
}

function formatDuration(seconds: number | undefined | null): string {
  if (!seconds) return 'Unknown';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const parts = [];
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(' ');
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString('en-US', { timeZone: 'UTC' }) + ' UTC';
}

export const alertService = {
  async sendDownAlert(site: Site, incident: Incident): Promise<void> {
    const debounceKey = `alert:down:${site.id}`;
    const alreadyAlerted = await redisClient.get(debounceKey);

    if (alreadyAlerted) {
      console.log(`Alert for site ${site.id} debounced (recently alerted).`);
      return;
    }

    // Set debounce key for 300s
    await redisClient.set(debounceKey, '1', 'EX', 300);

    await this.processAlerts(site, incident, 'down');
  },

  async sendRecoveryAlert(site: Site, incident: Incident): Promise<void> {
    await this.processAlerts(site, incident, 'recovered');
  },

  async sendReviewAlert(business: any, review: any): Promise<void> {
    try {
      if (review.rating > 2) return;

      const dedupKey = `alert:review:${review.id || review.external_id}`;
      const alreadyAlerted = await redisClient.get(dedupKey);
      if (alreadyAlerted) {
        console.log(`Alert for review ${review.id || review.external_id} debounced.`);
        return;
      }
      await redisClient.set(dedupKey, '1', 'EX', 30 * 24 * 3600); // 30 days

      const { data: configs, error } = await supabaseAdmin
        .from('alert_configs')
        .select('*')
        .eq('organization_id', business.organization_id)
        .eq('is_active', true);

      if (error || !configs) {
        console.error(`Failed to fetch alert configs for org ${business.organization_id}`);
        return;
      }

      const tasks = configs.map((config: any) => {
        const textSnippet = (review.review_text || review.text || '').substring(0, 100) + '...';
        const reviewerName = review.reviewer_name || review.reviewerName;

        if (config.channel === 'email') {
          return resend.emails.send({
            from: `LocalPulse <${env.RESEND_FROM_EMAIL}>`,
            to: config.destination,
            subject: `[ALERT] Bad Review for ${business.name}`,
            html: `<p>${reviewerName} left a ${review.rating}-star review on ${review.platform}:</p>
                   <p><em>'${textSnippet}'</em></p>
                   <p><a href="${env.FRONTEND_URL}/dashboard/reviews">View & Respond in LocalPulse</a></p>`
          });
        }
        
        if (config.channel === 'slack') {
          const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
          const payload = {
            blocks: [
              {
                type: 'section',
                text: {
                  type: 'mrkdwn',
                  text: `:warning: *New Bad Review for ${business.name}*`
                }
              },
              {
                type: 'section',
                fields: [
                  { type: 'mrkdwn', text: `*Platform:*\n${review.platform}` },
                  { type: 'mrkdwn', text: `*Rating:*\n${stars}` },
                  { type: 'mrkdwn', text: `*Reviewer:*\n${reviewerName}` }
                ]
              },
              {
                type: 'section',
                text: { type: 'mrkdwn', text: `> ${textSnippet}` }
              },
              {
                type: 'actions',
                elements: [
                  {
                    type: 'button',
                    text: { type: 'plain_text', text: 'View & Respond in LocalPulse' },
                    url: `${env.FRONTEND_URL}/dashboard/reviews`,
                    style: 'primary'
                  }
                ]
              }
            ]
          };
          
          return globalThis.fetch(config.destination, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }).then(res => {
            if (!res.ok) throw new Error(`Slack API error: ${res.statusText}`);
          });
        }

        return Promise.resolve();
      });

      await Promise.allSettled(tasks);
    } catch (err) {
      console.error(`Error sending review alert for business ${business.id}:`, err);
    }
  },

  async processAlerts(site: Site, incident: Incident, type: 'down' | 'recovered'): Promise<void> {
    try {
      // Load active configs
      const { data: configs, error } = await supabaseAdmin
        .from('alert_configs')
        .select('*')
        .eq('organization_id', site.organization_id)
        .eq('is_active', true);

      if (error || !configs) {
        console.error(`Failed to fetch alert configs for org ${site.organization_id}`);
        return;
      }

      const tasks = configs.map((config: any) => {
        switch (config.channel) {
          case 'email':
            return this.sendEmail(config, site, incident, type);
          case 'slack':
            return this.sendSlack(config, site, incident, type);
          case 'webhook':
            return this.sendWebhook(config, site, incident, type);
          default:
            return Promise.resolve();
        }
      });

      const results = await Promise.allSettled(tasks);
      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          console.error(`Failed to send alert (config: ${configs[index].id}):`, result.reason);
        }
      });
    } catch (err) {
      console.error(`Unexpected error processing alerts for site ${site.id}:`, err);
    }
  },

  async sendEmail(config: AlertConfig, site: Site, incident: Incident, type: 'down' | 'recovered'): Promise<void> {
    try {
      const templateName = type === 'down' ? 'site-down.html' : 'site-recovered.html';
      const templatePath = path.join(__dirname, '..', 'templates', templateName);
      let html = await fs.promises.readFile(templatePath, 'utf-8');

      const duration = formatDuration(incident.duration_seconds);
      const startedAt = formatDate(incident.started_at);

      html = html
        .replace(/{{site_name}}/g, site.name)
        .replace(/{{site_url}}/g, site.url)
        .replace(/{{started_at}}/g, startedAt)
        .replace(/{{status_code}}/g, incident.cause || 'Timeout/Error')
        .replace(/{{duration}}/g, duration);

      const subject = type === 'down' 
        ? `[DOWN] ${site.name} is unreachable`
        : `[RECOVERED] ${site.name} is back online`;

      await resend.emails.send({
        from: `LocalPulse <${env.RESEND_FROM_EMAIL}>`,
        to: config.destination,
        subject,
        html,
      });
    } catch (error) {
      console.error('Failed to send email alert:', error);
    }
  },

  async sendSlack(config: AlertConfig, site: Site, incident: Incident, type: 'down' | 'recovered'): Promise<void> {
    try {
      const isDown = type === 'down';
      const icon = isDown ? ':red_circle:' : ':large_green_circle:';
      const statusText = isDown ? 'DOWN' : 'RECOVERED';
      
      const payload: { blocks: any[] } = {
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `${icon} *${site.name}* is ${statusText}`
            }
          },
          {
            type: 'section',
            fields: [
              {
                type: 'mrkdwn',
                text: `*URL:*\n${site.url}`
              },
              {
                type: 'mrkdwn',
                text: `*Time (UTC):*\n${formatDate(incident.started_at)}`
              }
            ]
          }
        ]
      };

      if (!isDown) {
        payload.blocks[1].fields?.push({
          type: 'mrkdwn',
          text: `*Duration:*\n${formatDuration(incident.duration_seconds)}`
        });
      }

      payload.blocks.push({
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: {
              type: 'plain_text',
              text: 'Open Dashboard'
            },
            url: 'https://app.localpulse.io',
            style: isDown ? 'danger' : 'primary'
          }
        ]
      });

      const response = await globalThis.fetch(config.destination, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`Slack API error: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Failed to send Slack alert:', error);
    }
  },

  async sendWebhook(config: AlertConfig, site: Site, incident: Incident, type: 'down' | 'recovered'): Promise<void> {
    try {
      const payload = {
        event: type === 'down' ? 'site.down' : 'site.recovered',
        site,
        incident,
        timestamp: new Date().toISOString()
      };
      
      const payloadString = JSON.stringify(payload);
      
      const hmac = crypto
        .createHmac('sha256', env.LOCALPULSE_HMAC_SECRET)
        .update(payloadString)
        .digest('hex');

      const response = await globalThis.fetch(config.destination, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-LocalPulse-Signature': `sha256=${hmac}`
        },
        body: payloadString
      });

      if (!response.ok) {
        throw new Error(`Webhook API error: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Failed to send Webhook alert:', error);
    }
  }
};
