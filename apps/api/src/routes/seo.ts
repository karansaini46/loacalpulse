import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireLimit } from '../middleware/planGate';
import { addKeywordSchema, importKeywordsSchema } from '../schemas/seo.schema';
import {
  addKeyword,
  getKeywords,
  importKeywords,
  deleteKeyword,
  getRankHistory,
} from '../services/seo.service';

export const seoRouter = Router();

seoRouter.use(authenticate);

// GET /seo/keywords
seoRouter.get('/keywords', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const keywords = await getKeywords(orgId);
    res.json({ success: true, data: keywords, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// POST /seo/keywords
seoRouter.post('/keywords', requireLimit('keywords'), async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const data = addKeywordSchema.parse(req.body);
    const keyword = await addKeyword(orgId, data);
    res.status(201).json({ success: true, data: keyword, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// POST /seo/keywords/import
seoRouter.post('/keywords/import', requireLimit('keywords'), async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const data = importKeywordsSchema.parse(req.body);
    const result = await importKeywords(orgId, data);
    res.status(201).json({ success: true, data: result, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// DELETE /seo/keywords/:id
seoRouter.delete('/keywords/:id', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    await deleteKeyword(req.params.id, orgId);
    res.json({ success: true, data: null, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});

// GET /seo/keywords/:id/history
seoRouter.get('/keywords/:id/history', async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    const history = await getRankHistory(req.params.id, orgId);
    res.json({ success: true, data: history, timestamp: new Date().toISOString() });
  } catch (error) {
    next(error);
  }
});
