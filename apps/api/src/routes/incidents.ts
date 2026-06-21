import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { incidentService } from '../services/incident.service';

export const incidentsRouter = Router();

incidentsRouter.use(authenticate);

// GET /incidents — list org incidents
incidentsRouter.get('/', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const { status, siteId, page } = req.query;
    
    const filters = {
      status: status as string,
      siteId: siteId as string,
      page: page ? parseInt(page as string, 10) : 1
    };

    const incidents = await incidentService.getIncidents(orgId, filters);
    res.json({ success: true, data: incidents.data, meta: incidents.meta, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// GET /incidents/:id — incident detail with timeline
incidentsRouter.get('/:id', async (req, res, next) => {
  try {
    const incident = await incidentService.getIncidentDetail(req.params.id);
    res.json({ success: true, data: incident, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});
