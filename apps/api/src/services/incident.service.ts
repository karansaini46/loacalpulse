import { supabaseAdmin } from '../lib/supabase';
import { AppError } from '../lib/errors';
import { alertService } from './alert.service';

export const incidentService = {
  /**
   * Evaluates the current status of a site and manages its incident lifecycle.
   * - If newStatus is 'down' or 'degraded', ensures an open incident exists.
   * - If newStatus is 'up', resolves any open incidents.
   */
  async evaluate(siteId: string, newStatus: 'up' | 'down' | 'degraded', cause?: string | null): Promise<void> {
    try {
      // get site details for alerting
      const { data: site } = await supabaseAdmin
        .from('sites')
        .select('*')
        .eq('id', siteId)
        .single();
        
      if (!site) return;

      if (newStatus === 'down' || newStatus === 'degraded') {
        // Check if there is already an open incident
        const { data: openIncident } = await supabaseAdmin
          .from('incidents')
          .select('*')
          .eq('site_id', siteId)
          .eq('status', 'open')
          .maybeSingle();

        if (!openIncident) {
          // No open incident, create a new one
          const { data: newIncident, error } = await supabaseAdmin.from('incidents').insert({
            site_id: siteId,
            status: 'open',
            cause: cause || `Site check returned ${newStatus.toUpperCase()} status`,
          }).select().single();
          
          if (!error && newIncident) {
            await alertService.sendDownAlert(site, newIncident);
          }
        }
      } else if (newStatus === 'up') {
        // Resolve any currently open incidents
        const { data: openIncidents } = await supabaseAdmin
          .from('incidents')
          .select('*')
          .eq('site_id', siteId)
          .eq('status', 'open');

        if (openIncidents && openIncidents.length > 0) {
          const now = new Date();
          for (const incident of openIncidents) {
            const durationSeconds = Math.floor(
              (now.getTime() - new Date(incident.started_at).getTime()) / 1000
            );

            const { data: updatedIncident, error } = await supabaseAdmin
              .from('incidents')
              .update({
                status: 'resolved',
                resolved_at: now.toISOString(),
                duration_seconds: durationSeconds,
              })
              .eq('id', incident.id)
              .select().single();
              
            if (!error && updatedIncident) {
              await alertService.sendRecoveryAlert(site, updatedIncident);
            }
          }
        }
      }
    } catch (error) {
      console.error(`Failed to evaluate incident for site ${siteId}:`, error);
      throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to evaluate incident status');
    }
  },

  async getIncidents(orgId: string, filters: { status?: string, siteId?: string, page?: number }) {
    const limit = 20;
    const page = filters.page || 1;
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from('incidents')
      .select('*, sites!inner(*)', { count: 'exact' })
      .eq('sites.organization_id', orgId)
      .order('started_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (filters.status) {
      query = query.eq('status', filters.status);
    }
    if (filters.siteId) {
      query = query.eq('site_id', filters.siteId);
    }

    const { data, count, error } = await query;
    if (error) throw new AppError(500, 'DB_ERROR', error.message);

    return {
      data: data || [],
      meta: {
        total: count || 0,
        page,
        limit,
        totalPages: Math.ceil((count || 0) / limit)
      }
    };
  },

  async getIncidentDetail(incidentId: string) {
    const { data: incident, error } = await supabaseAdmin
      .from('incidents')
      .select('*, sites(*)')
      .eq('id', incidentId)
      .single();

    if (error || !incident) {
      throw new AppError(404, 'NOT_FOUND', 'Incident not found');
    }

    let checksQuery = supabaseAdmin
      .from('uptime_checks')
      .select('*')
      .eq('site_id', incident.site_id)
      .gte('checked_at', incident.started_at)
      .order('checked_at', { ascending: true });

    if (incident.resolved_at) {
      checksQuery = checksQuery.lte('checked_at', incident.resolved_at);
    }

    const { data: checks } = await checksQuery;

    return {
      ...incident,
      uptime_checks: checks || []
    };
  },

  async getSiteIncidents(siteId: string) {
    const { data, error } = await supabaseAdmin
      .from('incidents')
      .select('*')
      .eq('site_id', siteId)
      .order('started_at', { ascending: false });

    if (error) throw new AppError(500, 'DB_ERROR', error.message);
    return data || [];
  }
};
