import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase';
import { authenticate } from '../middleware/auth';
import { reviewAiService } from '../services/review-ai.service';
import { redisClient } from '../lib/redis';

export const reviewResponsesRouter = Router();

reviewResponsesRouter.use(authenticate);

async function checkOrgAccess(userId: string, orgId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('organization_members')
    .select('id')
    .eq('user_id', userId)
    .eq('organization_id', orgId)
    .single();
  return !error && !!data;
}

reviewResponsesRouter.post('/:reviewId/generate-response', async (req: Request, res: Response): Promise<any> => {
  try {
    const { reviewId } = req.params;

    // Fetch review and joined business
    const { data: review, error: reviewError } = await supabaseAdmin
      .from('reviews')
      .select('*, businesses(id, name, organization_id)')
      .eq('id', reviewId)
      .single();

    if (reviewError || !review || !review.businesses) {
      return res.status(404).json({ success: false, error: 'Review not found' });
    }

    const orgId = (review.businesses as any).organization_id;
    const hasAccess = await checkOrgAccess(req.user!.id, orgId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }

    // Rate Limiting (20 per org per day)
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const rateLimitKey = `ai:limit:${orgId}:${today}`;
    
    const countStr = await redisClient.get(rateLimitKey);
    const count = countStr ? parseInt(countStr, 10) : 0;
    
    if (count >= 20) {
      return res.status(429).json({ success: false, error: 'Daily AI response generation limit reached' });
    }

    // Generate responses
    const variants = await reviewAiService.generateResponses(review, review.businesses);

    // Increment and set expiry if it's a new key
    const multi = redisClient.multi();
    multi.incr(rateLimitKey);
    if (count === 0) {
      multi.expire(rateLimitKey, 24 * 3600);
    }
    await multi.exec();

    return res.json({ success: true, data: variants });
  } catch (error) {
    console.error('Generate response error:', error);
    return res.status(500).json({ success: false, error: 'Failed to generate responses' });
  }
});

reviewResponsesRouter.patch('/:reviewId/responded', async (req: Request, res: Response): Promise<any> => {
  try {
    const { reviewId } = req.params;
    const { responded } = req.body;

    const { data: review, error: reviewError } = await supabaseAdmin
      .from('reviews')
      .select('*, businesses(id, organization_id)')
      .eq('id', reviewId)
      .single();

    if (reviewError || !review || !review.businesses) {
      return res.status(404).json({ success: false, error: 'Review not found' });
    }

    const orgId = (review.businesses as any).organization_id;
    const hasAccess = await checkOrgAccess(req.user!.id, orgId);
    if (!hasAccess) {
      return res.status(403).json({ success: false, error: 'Forbidden' });
    }

    const { data: updatedReview, error: updateError } = await supabaseAdmin
      .from('reviews')
      .update({ response_sent: responded })
      .eq('id', reviewId)
      .select()
      .single();

    if (updateError) throw updateError;

    return res.json({ success: true, data: updatedReview });
  } catch (error) {
    console.error('Update response status error:', error);
    return res.status(500).json({ success: false, error: 'Failed to update review status' });
  }
});
