import { supabaseAdmin } from '../lib/supabase';
import { AppError } from '../lib/errors';
import { addImmediateRankCheck } from '../lib/queue';
import { invalidateUsageCache } from './usage.service';
import type { AddKeywordInput, ImportKeywordsInput } from '../schemas/seo.schema';

export interface KeywordWithRank {
  id: string;
  keyword: string;
  target_url: string;
  country_code: string;
  language: string;
  is_active: boolean;
  created_at: string;
  currentPosition: number | null;
  previousPosition: number | null;
  change: number | null;
  lastCheckedAt: string | null;
}

export interface RankHistoryPoint {
  id: string;
  position: number | null;
  checked_at: string;
}

export async function addKeyword(orgId: string, data: AddKeywordInput) {
  // Check duplicate
  const { data: existing } = await supabaseAdmin
    .from('keywords')
    .select('id')
    .eq('organization_id', orgId)
    .eq('keyword', data.keyword)
    .eq('country_code', data.countryCode)
    .maybeSingle();

  if (existing) {
    throw new AppError(400, 'BAD_REQUEST', 'Keyword is already being tracked for this country');
  }

  const { data: keyword, error } = await supabaseAdmin
    .from('keywords')
    .insert({
      organization_id: orgId,
      keyword: data.keyword,
      target_url: data.targetUrl || '',
      country_code: data.countryCode,
      language: data.language,
    })
    .select('*')
    .single();

  if (error || !keyword) {
    throw new AppError(500, 'INTERNAL_SERVER_ERROR', `Failed to add keyword: ${error?.message}`);
  }

  // enqueue rank check
  addImmediateRankCheck(keyword.id).catch(err => console.error(err));

  // invalidate cache
  await invalidateUsageCache(orgId);

  return keyword;
}

export async function getKeywords(orgId: string): Promise<KeywordWithRank[]> {
  const { data: keywords, error } = await supabaseAdmin
    .from('keywords')
    .select('*')
    .eq('organization_id', orgId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to fetch keywords');
  }

  if (!keywords || keywords.length === 0) return [];

  // get latest two rank_history points for each keyword to calculate change
  const enriched = await Promise.all(
    keywords.map(async (kw) => {
      const { data: history } = await supabaseAdmin
        .from('rank_history')
        .select('position, checked_at')
        .eq('keyword_id', kw.id)
        .order('checked_at', { ascending: false })
        .limit(2);

      let currentPosition: number | null = null;
      let previousPosition: number | null = null;
      let change: number | null = null;
      let lastCheckedAt: string | null = null;

      if (history && history.length > 0) {
        currentPosition = history[0].position;
        lastCheckedAt = history[0].checked_at;
        if (history.length > 1) {
          previousPosition = history[1].position;
          if (currentPosition !== null && previousPosition !== null) {
            change = currentPosition - previousPosition;
          }
        }
      }

      return {
        ...kw,
        currentPosition,
        previousPosition,
        change,
        lastCheckedAt
      } as KeywordWithRank;
    })
  );

  return enriched;
}

export async function importKeywords(orgId: string, data: ImportKeywordsInput) {
  let imported = 0;
  let skipped = 0;
  const errors: { keyword: string; error: string }[] = [];

  for (const kw of data.keywords) {
    try {
      // Check duplicate
      const { data: existing } = await supabaseAdmin
        .from('keywords')
        .select('id')
        .eq('organization_id', orgId)
        .eq('keyword', kw.keyword)
        .eq('country_code', kw.countryCode)
        .maybeSingle();

      if (existing) {
        skipped++;
        continue;
      }

      const { data: keyword, error } = await supabaseAdmin
        .from('keywords')
        .insert({
          organization_id: orgId,
          keyword: kw.keyword,
          target_url: kw.targetUrl || '',
          country_code: kw.countryCode,
          language: kw.language,
        })
        .select('id')
        .single();

      if (error || !keyword) {
        errors.push({ keyword: kw.keyword, error: error?.message || 'Insert failed' });
        continue;
      }

      addImmediateRankCheck(keyword.id).catch(err => console.error(err));
      imported++;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      errors.push({ keyword: kw.keyword, error: msg });
    }
  }

  if (imported > 0) {
    await invalidateUsageCache(orgId);
  }

  return { imported, skipped, errors };
}

export async function deleteKeyword(keywordId: string, orgId: string) {
  const { data: existing, error: findError } = await supabaseAdmin
    .from('keywords')
    .select('id')
    .eq('id', keywordId)
    .eq('organization_id', orgId)
    .single();

  if (findError || !existing) {
    throw new AppError(404, 'NOT_FOUND', 'Keyword not found');
  }

  const { error } = await supabaseAdmin
    .from('keywords')
    .delete()
    .eq('id', keywordId);

  if (error) {
    throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to delete keyword');
  }

  await invalidateUsageCache(orgId);
}

export async function getRankHistory(keywordId: string, orgId: string): Promise<RankHistoryPoint[]> {
  // verify ownership
  const { data: existing, error: findError } = await supabaseAdmin
    .from('keywords')
    .select('id')
    .eq('id', keywordId)
    .eq('organization_id', orgId)
    .single();

  if (findError || !existing) {
    throw new AppError(404, 'NOT_FOUND', 'Keyword not found');
  }

  const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();

  const { data: history, error } = await supabaseAdmin
    .from('rank_history')
    .select('id, position, checked_at')
    .eq('keyword_id', keywordId)
    .gte('checked_at', ninetyDaysAgo)
    .order('checked_at', { ascending: true });

  if (error) {
    throw new AppError(500, 'INTERNAL_SERVER_ERROR', 'Failed to fetch rank history');
  }

  return history || [];
}
