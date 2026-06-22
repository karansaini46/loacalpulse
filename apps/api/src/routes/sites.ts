import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireLimit } from '../middleware/planGate';
import { createSiteSchema, updateSiteSchema } from '../schemas/site.schema';
import {
  createSite,
  getSites,
  getSiteById,
  updateSite,
  deleteSite,
  testSite,
} from '../services/site.service';
import { AppError } from '../lib/errors';
import { incidentService } from '../services/incident.service';

export const sitesRouter = Router();

sitesRouter.use(authenticate);

// GET /sites — List all sites for the organization
sitesRouter.get('/', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const sites = await getSites(orgId);
    res.json({ success: true, data: sites, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// POST /sites — Create a new site (plan-gated)
sitesRouter.post('/', requireLimit('sites'), async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const data = createSiteSchema.parse(req.body);
    const site = await createSite(orgId, data);
    res.status(201).json({ success: true, data: site, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// GET /sites/:id — Get site details
sitesRouter.get('/:id', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const site = await getSiteById(req.params.id, orgId);
    res.json({ success: true, data: site, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// PATCH /sites/:id — Update a site
sitesRouter.patch('/:id', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const data = updateSiteSchema.parse(req.body);
    const site = await updateSite(req.params.id, orgId, data);
    res.json({ success: true, data: site, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// DELETE /sites/:id — Delete a site
sitesRouter.delete('/:id', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    await deleteSite(req.params.id, orgId);
    res.json({ success: true, data: null, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// POST /sites/:id/test — Run an immediate check (no plan gate)
sitesRouter.post('/:id/test', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const check = await testSite(req.params.id, orgId);
    res.json({ success: true, data: check, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// GET /sites/:id/incidents — site incident history
sitesRouter.get('/:id/incidents', async (req, res, next) => {
  try {
    const incidents = await incidentService.getSiteIncidents(req.params.id);
    res.json({ success: true, data: incidents, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

