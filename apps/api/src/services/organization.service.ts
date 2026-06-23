import { supabaseAdmin } from '../lib/supabase';
import { AppError } from '../lib/errors';
import { MemberRole, PlanTier } from '@localpulse/shared';
import jwt from 'jsonwebtoken';
import { Resend } from 'resend';
import { env } from '../config/env';
import { PLAN_LIMITS } from '../constants/plans';

const resend = new Resend(env.RESEND_API_KEY);

const generateSlug = async (name: string): Promise<string> => {
  const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  let slug = baseSlug;
  let counter = 1;
  while (true) {
    const { data } = await supabaseAdmin.from('organizations').select('id').eq('slug', slug).maybeSingle();
    if (!data) return slug;
    slug = `${baseSlug}-${Math.floor(Math.random() * 10000)}`;
    if (counter++ > 10) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Could not generate unique slug');
  }
};

export const createOrganization = async (userId: string, data: { name: string; plan?: PlanTier }) => {
  const slug = await generateSlug(data.name);
  
  const { data: org, error: orgError } = await supabaseAdmin
    .from('organizations')
    .insert({ name: data.name, slug, plan_tier: data.plan || PlanTier.Free })
    .select('*')
    .single();

  if (orgError || !org) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to create organization');

  const { error: memberError } = await supabaseAdmin
    .from('organization_members')
    .insert({ organization_id: org.id, user_id: userId, role: MemberRole.Owner });

  if (memberError) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to add owner to organization');

  return org;
};

export const getOrganization = async (orgId: string) => {
  const { data, error } = await supabaseAdmin
    .from('organizations')
    .select(`
      *,
      members:organization_members(
        role,
        user_id
      )
    `)
    .eq('id', orgId)
    .single();

  if (error || !data) throw new AppError(404, 'NOT_FOUND', 'Organization not found');
  return data;
};

export const updateOrganization = async (orgId: string, data: { name?: string }) => {
  const { data: org, error } = await supabaseAdmin
    .from('organizations')
    .update(data)
    .eq('id', orgId)
    .select('*')
    .single();

  if (error || !org) throw new AppError(404, 'NOT_FOUND', 'Organization not found');
  return org;
};

export const inviteMember = async (orgId: string, email: string, role: MemberRole, invitedByUserId: string) => {
  const { data: org } = await supabaseAdmin.from('organizations').select('plan_tier').eq('id', orgId).single();
  if (!org) throw new AppError(404, 'NOT_FOUND', 'Organization not found');

  const limit = PLAN_LIMITS[org.plan_tier as PlanTier].seats;
  if (limit !== -1) {
    const { count } = await supabaseAdmin.from('organization_members').select('*', { count: 'exact', head: true }).eq('organization_id', orgId);
    if ((count || 0) >= limit) {
      throw new AppError(403, 'PLAN_LIMIT_REACHED', `Seat limit of ${limit} reached`);
    }
  }

  const token = jwt.sign({ orgId, role, email }, env.JWT_SECRET, { expiresIn: '48h' });
  const acceptLink = `${env.FRONTEND_URL}/accept-invite?token=${token}`;

  await resend.emails.send({
    from: 'invites@localpulse.com',
    to: email,
    subject: 'You have been invited to join an organization',
    html: `<p>Click <a href="${acceptLink}">here</a> to accept your invitation.</p>`
  });
};

export const acceptInvite = async (token: string, currentUserId?: string) => {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as { orgId: string; role: MemberRole; email: string };
    
    let userId = currentUserId;
    if (!userId) {
      const { data: user } = await supabaseAdmin.from('users').select('id').eq('email', decoded.email).maybeSingle();
      userId = user?.id;
    }

    if (!userId) {
      throw new AppError(400, 'BAD_REQUEST', 'User account not found. Please register first.');
    }

    const { data: existingMember } = await supabaseAdmin
      .from('organization_members')
      .select('id')
      .eq('organization_id', decoded.orgId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existingMember) {
      throw new AppError(400, 'BAD_REQUEST', 'You are already a member');
    }

    const { data: org } = await supabaseAdmin.from('organizations').select('plan_tier').eq('id', decoded.orgId).single();
    if (!org) throw new AppError(404, 'NOT_FOUND', 'Organization not found');

    const limit = PLAN_LIMITS[org.plan_tier as PlanTier].seats;
    if (limit !== -1) {
      const { count } = await supabaseAdmin.from('organization_members').select('*', { count: 'exact', head: true }).eq('organization_id', decoded.orgId);
      if ((count || 0) >= limit) {
        throw new AppError(403, 'PLAN_LIMIT_REACHED', `Seat limit reached for this organization`);
      }
    }

    const { error } = await supabaseAdmin
      .from('organization_members')
      .insert({ organization_id: decoded.orgId, user_id: userId, role: decoded.role });
      
    if (error) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to join organization');
    
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired invite token');
  }
};

const getOwnerCount = async (orgId: string): Promise<number> => {
  const { count } = await supabaseAdmin
    .from('organization_members')
    .select('*', { count: 'exact', head: true })
    .eq('organization_id', orgId)
    .eq('role', MemberRole.Owner);
  return count || 0;
};

export const removeMember = async (orgId: string, userId: string, removedByUserId: string) => {
  const { data: targetMember } = await supabaseAdmin
    .from('organization_members')
    .select('role')
    .eq('organization_id', orgId)
    .eq('user_id', userId)
    .maybeSingle();

  if (!targetMember) throw new AppError(404, 'NOT_FOUND', 'Member not found');

  if (targetMember.role === MemberRole.Owner) {
    const ownerCount = await getOwnerCount(orgId);
    if (ownerCount <= 1 && userId === removedByUserId) {
      throw new AppError(403, 'FORBIDDEN', 'Cannot remove yourself as the last owner of the organization');
    }
    if (userId !== removedByUserId) {
      throw new AppError(403, 'FORBIDDEN', 'Cannot remove another owner');
    }
  }

  const { error } = await supabaseAdmin
    .from('organization_members')
    .delete()
    .eq('organization_id', orgId)
    .eq('user_id', userId);

  if (error) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to remove member');
};

export const updateMemberRole = async (orgId: string, userId: string, role: MemberRole) => {
  const { data: targetMember } = await supabaseAdmin
    .from('organization_members')
    .select('role')
    .eq('organization_id', orgId)
    .eq('user_id', userId)
    .maybeSingle();

  if (!targetMember) throw new AppError(404, 'NOT_FOUND', 'Member not found');

  if (targetMember.role === MemberRole.Owner && role !== MemberRole.Owner) {
    const ownerCount = await getOwnerCount(orgId);
    if (ownerCount <= 1) {
      throw new AppError(403, 'FORBIDDEN', 'Cannot downgrade the last owner of the organization');
    }
  }

  const { error } = await supabaseAdmin
    .from('organization_members')
    .update({ role })
    .eq('organization_id', orgId)
    .eq('user_id', userId);

  if (error) throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to update member role');
};
