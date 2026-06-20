import { env } from '../config/env';

export interface SerpResult {
  position: number; // 1-based rank
  page: number; // 1 = first page (1-10), 2 = second page (11-20)
  url: string; // URL that ranked
  title: string; // Page title
  notFound: boolean; // true if target URL not in top 100
}

export class RateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class CreditError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CreditError';
  }
}

function fuzzyMatchUrl(foundUrl: string, targetUrl: string): boolean {
  const normalize = (u: string) => {
    try {
      const parsed = new URL(u);
      return (parsed.hostname.replace(/^www\./, '') + parsed.pathname).replace(/\/$/, '').toLowerCase();
    } catch {
      return u.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '').toLowerCase();
    }
  };
  return normalize(foundUrl) === normalize(targetUrl);
}

export async function fetchRank(
  keyword: string,
  countryCode: string,
  language: string,
  targetUrl?: string
): Promise<SerpResult> {
  const params = new URLSearchParams({
    api_key: env.SERPAPI_KEY,
    q: keyword,
    gl: countryCode,
    hl: language,
    num: '100',
    engine: 'google',
  });

  const url = `https://serpapi.com/search?${params.toString()}`;

  const response = await fetch(url);

  if (response.status === 429) {
    throw new RateLimitError('SerpAPI rate limit exceeded (429)');
  }
  if (response.status === 402) {
    throw new CreditError('SerpAPI out of credits (402)');
  }
  if (!response.ok) {
    throw new Error(`SerpAPI request failed with status: ${response.status}`);
  }

  let data;
  try {
    data = await response.json();
  } catch (err) {
    throw new Error('Failed to parse SerpAPI response as JSON');
  }

  if (data.error) {
    if (data.error.toLowerCase().includes('credit')) {
      throw new CreditError(`SerpAPI returned credit error: ${data.error}`);
    }
    throw new Error(`SerpAPI returned error: ${data.error}`);
  }

  const organicResults = data.organic_results || [];

  if (targetUrl) {
    for (const result of organicResults) {
      if (result.link && fuzzyMatchUrl(result.link, targetUrl)) {
        const position = result.position;
        return {
          position,
          page: Math.ceil(position / 10),
          url: result.link,
          title: result.title || '',
          notFound: false,
        };
      }
    }
    
    // Not found in top 100
    return {
      position: 101,
      page: 11,
      url: '',
      title: '',
      notFound: true,
    };
  } else {
    // If no targetUrl is provided, just return the #1 result
    if (organicResults.length > 0) {
      const top = organicResults[0];
      return {
        position: top.position,
        page: Math.ceil(top.position / 10),
        url: top.link,
        title: top.title || '',
        notFound: false,
      };
    }
    return {
      position: 101,
      page: 11,
      url: '',
      title: '',
      notFound: true,
    };
  }
}
