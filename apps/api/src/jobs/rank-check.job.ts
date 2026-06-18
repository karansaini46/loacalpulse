import { supabaseAdmin } from '../lib/supabase';
import { fetchRank } from '../lib/serpapi';

export async function checkKeywordRank(keywordId: string): Promise<void> {
  const { data: keyword, error } = await supabaseAdmin
    .from('keywords')
    .select('*')
    .eq('id', keywordId)
    .single();

  if (error || !keyword) {
    throw new Error(`Failed to fetch keyword ${keywordId}: ${error?.message}`);
  }

  if (!keyword.is_active) {
    console.log(`Skipping inactive keyword ${keywordId}`);
    return;
  }

  console.log(`Checking rank for keyword: "${keyword.keyword}" (ID: ${keywordId})`);

  // Call serpapi
  const result = await fetchRank(
    keyword.keyword,
    keyword.country_code,
    keyword.language,
    keyword.target_url
  );

  console.log(`[Cost/Credit Track] Used 1 SerpAPI search for keyword "${keyword.keyword}"`);

  // Insert into rank_history
  const { error: insertError } = await supabaseAdmin
    .from('rank_history')
    .insert({
      keyword_id: keywordId,
      position: result.notFound ? null : result.position,
      url_found: result.url,
      page: result.page,
      checked_at: new Date().toISOString()
    });

  if (insertError) {
    throw new Error(`Failed to save rank history for ${keywordId}: ${insertError.message}`);
  }

  // Calculate position change to flag for notification
  const { data: previousHistory } = await supabaseAdmin
    .from('rank_history')
    .select('position')
    .eq('keyword_id', keywordId)
    .order('checked_at', { ascending: false })
    .limit(2);

  if (previousHistory && previousHistory.length > 1) {
    const prevPosition = previousHistory[1].position;
    const currPosition = previousHistory[0].position;
    
    if (prevPosition !== null && currPosition !== null) {
      const change = prevPosition - currPosition; // positive means improved
      if (change >= 3) {
        console.log(`[Notification Flag] Keyword "${keyword.keyword}" improved by ${change} places!`);
        // TODO: Enqueue notification or email to organization owner
      }
    }
  }
}
