import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { supabaseAdmin } from '../lib/supabase';
import { z } from 'zod';
import { AppError } from '../lib/errors';
import { alertService } from '../services/alert.service';

export const alertConfigsRouter = Router();

alertConfigsRouter.use(authenticate);

const createConfigSchema = z.object({
  channel: z.enum(['email', 'slack', 'webhook']),
  destination: z.string().min(1),
  module_type: z.string().default('uptime'),
  is_active: z.boolean().default(true)
});

const updateConfigSchema = z.object({
  destination: z.string().min(1).optional(),
  is_active: z.boolean().optional()
});

alertConfigsRouter.get('/', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const { data, error } = await supabaseAdmin
      .from('alert_configs')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw new AppError(500, 'DB_ERROR', error.message);
    res.json({ success: true, data: data || [], timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

alertConfigsRouter.post('/', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const parsed = createConfigSchema.parse(req.body);
    
    const { data, error } = await supabaseAdmin
      .from('alert_configs')
      .insert({
        organization_id: orgId,
        ...parsed
      })
      .select()
      .single();

    if (error) throw new AppError(500, 'DB_ERROR', error.message);
    res.status(201).json({ success: true, data, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

alertConfigsRouter.patch('/:id', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const parsed = updateConfigSchema.parse(req.body);

    const { data, error } = await supabaseAdmin
      .from('alert_configs')
      .update(parsed)
      .eq('id', req.params.id)
      .eq('organization_id', orgId)
      .select()
      .single();

    if (error) throw new AppError(500, 'DB_ERROR', error.message);
    if (!data) throw new AppError(404, 'NOT_FOUND', 'Config not found');
    
    res.json({ success: true, data, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

alertConfigsRouter.delete('/:id', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const { error, count } = await supabaseAdmin
      .from('alert_configs')
      .delete({ count: 'exact' })
      .eq('id', req.params.id)
      .eq('organization_id', orgId);

    if (error) throw new AppError(500, 'DB_ERROR', error.message);
    if (count === 0) throw new AppError(404, 'NOT_FOUND', 'Config not found');
    
    res.json({ success: true, data: null, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

alertConfigsRouter.post('/:id/test', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    
    // Fetch config
    const { data: config, error } = await supabaseAdmin
      .from('alert_configs')
      .select('*')
      .eq('id', req.params.id)
      .eq('organization_id', orgId)
      .single();

    if (error || !config) throw new AppError(404, 'NOT_FOUND', 'Config not found');

    // Create a mock site and incident
    const mockSite = {
      id: '00000000-0000-0000-0000-000000000000',
      name: 'Test Site',
      url: 'https://example.com',
      organization_id: orgId
    };

    const mockIncident = {
      id: '00000000-0000-0000-0000-000000000000',
      started_at: new Date().toISOString(),
      cause: 'Test notification'
    };

    // Use alertService depending on channel
    if (config.channel === 'email') {
      await alertService.sendEmail(config, mockSite, mockIncident, 'down');
    } else if (config.channel === 'slack') {
      await alertService.sendSlack(config, mockSite, mockIncident, 'down');
    } else if (config.channel === 'webhook') {
      await alertService.sendWebhook(config, mockSite, mockIncident, 'down');
    }

    res.json({ success: true, data: { sent: true }, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});
