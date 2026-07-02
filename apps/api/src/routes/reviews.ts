import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase';
import { authenticate } from '../middleware/auth';
import { googlePlacesService } from '../services/googleplaces.service';
import { addRepeatableReviewCheck } from '../lib/queue';

export const reviewsRouter = Router();

// Middleware to ensure user is authenticated
reviewsRouter.use(authenticate);

/**
 * Helper to check if user has access to organization
 */
async function checkOrgAccess(userId: string, orgId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from('organization_members')
    .select('role')
    .eq('user_id', userId)
    .eq('organization_id', orgId)
    .maybeSingle();
  return !!data;
}

/**
 * GET /reviews/businesses
 * List businesses for an organization
 */
reviewsRouter.get('/businesses', async (req: Request, res: Response) => {
  try {
    const { orgId } = req.query;
    if (!orgId || typeof orgId !== 'string') {
      return res.status(400).json({ success: false, error: 'orgId is required' });
    }

    const hasAccess = await checkOrgAccess(req.user!.id, orgId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }

    const { data: businesses, error } = await supabaseAdmin
      .from('businesses')
      .select('*')
      .eq('organization_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ success: true, data: businesses });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /reviews/businesses/search
 * Search Google Places by name and location
 */
reviewsRouter.get('/businesses/search', async (req: Request, res: Response) => {
  try {
    const { name, location } = req.query;
    if (!name || typeof name !== 'string' || !location || typeof location !== 'string') {
      return res.status(400).json({ success: false, error: 'name and location are required' });
    }

    const results = await googlePlacesService.searchBusiness(name, location);
    res.json({ success: true, data: results });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /reviews/businesses
 * Add a new business to monitor
 */
reviewsRouter.post('/businesses', async (req: Request, res: Response) => {
  try {
    const { orgId, name, google_place_id, yelp_business_id } = req.body;
    
    if (!orgId || !name) {
      return res.status(400).json({ success: false, error: 'orgId and name are required' });
    }

    const hasAccess = await checkOrgAccess(req.user!.id, orgId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }

    const { data: business, error } = await supabaseAdmin
      .from('businesses')
      .insert({
        organization_id: orgId,
        name,
        google_place_id,
        yelp_business_id
      })
      .select()
      .single();

    if (error) throw error;

    const { data: org } = await supabaseAdmin
      .from('organizations')
      .select('plan_tier')
      .eq('id', orgId)
      .single();

    // Schedule sync job
    const plan = org?.plan_tier || 'free';
    const intervalHours = (plan === 'pro' || plan === 'agency') ? 6 : 24;
    await addRepeatableReviewCheck(business.id, intervalHours * 3600 * 1000);

    res.json({ success: true, data: business });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /reviews/businesses/:id
 * Remove business
 */
reviewsRouter.delete('/businesses/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const { data: business } = await supabaseAdmin
      .from('businesses')
      .select('organization_id')
      .eq('id', id)
      .single();

    if (!business) {
      return res.status(404).json({ success: false, error: 'Business not found' });
    }

    const hasAccess = await checkOrgAccess(req.user!.id, business.organization_id);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }

    const { error } = await supabaseAdmin
      .from('businesses')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({ success: true, data: { deleted: true } });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /reviews/businesses/:id/reviews
 * Get paginated, filterable reviews
 */
reviewsRouter.get('/businesses/:id/reviews', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { platform, rating, responded } = req.query;

    const { data: business } = await supabaseAdmin
      .from('businesses')
      .select('organization_id')
      .eq('id', id)
      .single();

    if (!business) {
      return res.status(404).json({ success: false, error: 'Business not found' });
    }

    const hasAccess = await checkOrgAccess(req.user!.id, business.organization_id);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }

    let query = supabaseAdmin
      .from('reviews')
      .select('*')
      .eq('business_id', id)
      .order('review_date', { ascending: false });

    if (platform && platform !== 'all') {
      query = query.eq('platform', platform);
    }

    if (rating && rating !== 'all') {
      const parts = (rating as string).split('-');
      if (parts.length === 2) {
        query = query.gte('rating', Number(parts[0])).lte('rating', Number(parts[1]));
      } else {
        query = query.eq('rating', Number(rating));
      }
    }

    if (responded === 'true') {
      query = query.eq('response_sent', true);
    } else if (responded === 'false') {
      query = query.eq('response_sent', false);
    }

    const { data: reviews, error } = await query;

    if (error) throw error;

    res.json({ success: true, data: reviews });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /reviews/:reviewId
 * Mark review as responded
 */
reviewsRouter.patch('/:reviewId', async (req: Request, res: Response) => {
  try {
    const { reviewId } = req.params;
    const { response_sent } = req.body;
    
    // Validate access implicitly by finding business
    const { data: review, error: reviewError } = await supabaseAdmin
      .from('reviews')
      .select('businesses(organization_id)')
      .eq('id', reviewId)
      .single();

    if (reviewError || !review) {
      return res.status(404).json({ success: false, error: 'Review not found' });
    }
    
    const orgId = (review.businesses as any).organization_id;
    const hasAccess = await checkOrgAccess(req.user!.id, orgId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }

    const { data: updated, error } = await supabaseAdmin
      .from('reviews')
      .update({ response_sent: !!response_sent })
      .eq('id', reviewId)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});
