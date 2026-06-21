import { Router } from 'express';
import { authenticate, optionalAuth } from '../middleware/auth';
import { createOrganization, getOrganization, updateOrganization, inviteMember, acceptInvite, removeMember, updateMemberRole } from '../services/organization.service';
import { createOrgSchema, updateOrgSchema, inviteMemberSchema, updateRoleSchema } from '../schemas/organization.schema';
import { AppError } from '../lib/errors';

export const organizationsRouter = Router();

organizationsRouter.post('/', authenticate, async (req, res, next) => {
  try {
    const data = createOrgSchema.parse(req.body);
    const org = await createOrganization(req.user!.id, data);
    res.json({ success: true, data: org, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

organizationsRouter.get('/:id', authenticate, async (req, res, next) => {
  try {
    const org = await getOrganization(req.params.id);
    res.json({ success: true, data: org, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

organizationsRouter.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const data = updateOrgSchema.parse(req.body);
    const org = await updateOrganization(req.params.id, data);
    res.json({ success: true, data: org, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

organizationsRouter.get('/:id/members', authenticate, async (req, res, next) => {
  try {
    const org = await getOrganization(req.params.id);
    res.json({ success: true, data: org.members, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

organizationsRouter.post('/:id/members/invite', authenticate, async (req, res, next) => {
  try {
    const data = inviteMemberSchema.parse(req.body);
    await inviteMember(req.params.id, data.email, data.role, req.user!.id);
    res.json({ success: true, data: null, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

organizationsRouter.delete('/:id/members/:userId', authenticate, async (req, res, next) => {
  try {
    await removeMember(req.params.id, req.params.userId, req.user!.id);
    res.json({ success: true, data: null, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

organizationsRouter.patch('/:id/members/:userId/role', authenticate, async (req, res, next) => {
  try {
    const data = updateRoleSchema.parse(req.body);
    await updateMemberRole(req.params.id, req.params.userId, data.role);
    res.json({ success: true, data: null, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});

organizationsRouter.post('/accept-invite', optionalAuth, async (req, res, next) => {
  try {
    const { token } = req.body;
    if (!token) throw new AppError(400, 'BAD_REQUEST', 'Token is required');
    await acceptInvite(token, req.user?.id);
    res.json({ success: true, data: null, timestamp: new Date().toISOString() });
  } catch (error) { next(error); }
});
