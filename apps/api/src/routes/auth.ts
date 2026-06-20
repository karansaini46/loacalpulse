import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { supabaseAdmin } from '../lib/supabase';

export const authRouter = Router();

authRouter.get('/me', authenticate, async (req, res, next) => {
  try {
    const orgId = req.user!.organization.id;
    
    const [sitesRes, keywordsRes, businessesRes, appointmentsRes] = await Promise.all([
      supabaseAdmin.from('sites').select('*', { count: 'exact', head: true }).eq('organization_id', orgId),
      supabaseAdmin.from('keywords').select('*, sites!inner(organization_id)', { count: 'exact', head: true }).eq('sites.organization_id', orgId),
      supabaseAdmin.from('businesses').select('*', { count: 'exact', head: true }).eq('organization_id', orgId),
      supabaseAdmin.from('appointments').select('*, businesses!inner(organization_id)', { count: 'exact', head: true })
        .eq('businesses.organization_id', orgId)
        .gte('created_at', new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString())
    ]);
    
    res.json({
      success: true,
      data: {
        user: req.user,
        usage: {
          sites: sitesRes.count ?? 0,
          keywords: keywordsRes.count ?? 0,
          businesses: businessesRes.count ?? 0,
          appointmentsPerMonth: appointmentsRes.count ?? 0,
        }
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/logout', authenticate, async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      // Supabase admin.signOut takes a jwt token to invalidate that specific user's session
      await supabaseAdmin.auth.admin.signOut(token);
    }
    res.json({
      success: true,
      data: null,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});
