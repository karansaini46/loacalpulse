import { supabaseAdmin } from '../lib/supabase';
import { addRepeatableCheck, removeRepeatableCheck } from '../lib/queue';
import { redisPublisher, redisSubscriber } from '../lib/redis';
import type { SiteWithStatus } from '@localpulse/shared';

// For typing purposes, we need a minimal subset of Site properties
interface SiteInfo {
  id: string;
  check_interval_seconds: number;
}

export const monitorService = {
  /**
   * Initializes the monitoring orchestrator.
   * Loads all active sites from the DB, schedules their repeating checks,
   * and sets up Redis pub/sub listeners for dynamic updates.
   */
  async initializeWorker(): Promise<void> {
    console.log('Initializing Monitor Service...');

    // Load all active sites from DB
    const { data: sites, error } = await supabaseAdmin
      .from('sites')
      .select('id, check_interval_seconds')
      .eq('is_active', true)
      .eq('uptime_enabled', true);

    if (error) {
      console.error('Failed to load active sites on monitor initialization:', error.message);
    } else if (sites) {
      console.log(`Scheduling checks for ${sites.length} active sites...`);
      for (const site of sites) {
        await this.scheduleRepeatingCheck(site);
      }
    }

    // Subscribe to channels using dedicated subscriber
    redisSubscriber.subscribe('site:created', 'site:deleted', 'site:updated', (err, count) => {
      if (err) {
        console.error('Failed to subscribe to site events:', err.message);
      } else {
        console.log(`Subscribed to ${count} site event channels.`);
      }
    });

    redisSubscriber.on('message', async (channel, message) => {
      try {
        const data = JSON.parse(message);
        
        if (channel === 'site:created') {
          console.log(`Received site:created event for site ${data.id}`);
          await this.scheduleRepeatingCheck({
            id: data.id,
            check_interval_seconds: data.check_interval_seconds,
          });
        } else if (channel === 'site:deleted') {
          console.log(`Received site:deleted event for site ${data.id}`);
          await this.removeRepeatingCheck(data.id);
        } else if (channel === 'site:updated') {
          // If interval changed or it was disabled
          console.log(`Received site:updated event for site ${data.id}`);
          await this.removeRepeatingCheck(data.id);
          if (data.is_active && data.uptime_enabled) {
            await this.scheduleRepeatingCheck({
              id: data.id,
              check_interval_seconds: data.check_interval_seconds,
            });
          }
        }
      } catch (err) {
        console.error(`Error processing pub/sub message on channel ${channel}:`, err);
      }
    });
  },

  /**
   * Schedules a repeating check for a specific site in BullMQ.
   */
  async scheduleRepeatingCheck(site: SiteInfo): Promise<void> {
    try {
      // Uses the queue helper to add a repeatable job
      await addRepeatableCheck(site.id, site.check_interval_seconds * 1000);
    } catch (err) {
      console.error(`Failed to schedule repeating check for site ${site.id}:`, err);
    }
  },

  /**
   * Removes a repeating check from BullMQ.
   */
  async removeRepeatingCheck(siteId: string): Promise<void> {
    try {
      await removeRepeatableCheck(siteId);
    } catch (err) {
      console.error(`Failed to remove repeating check for site ${siteId}:`, err);
    }
  },
};
