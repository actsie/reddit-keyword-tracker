import { RedditPost, SearchParams, SearchResponse } from './types';

// Rate limiting
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 30;

export function checkRateLimit(clientId: string): boolean {
  const now = Date.now();
  const clientLimit = rateLimitMap.get(clientId);

  if (!clientLimit || now > clientLimit.resetTime) {
    rateLimitMap.set(clientId, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW,
    });
    return true;
  }

  if (clientLimit.count >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  clientLimit.count++;
  return true;
}

export async function searchReddit(params: SearchParams): Promise<SearchResponse> {
  try {
    // Build search query
    let searchQuery = params.query;

    // Handle quoted phrases
    if (searchQuery.includes('"')) {
      // Reddit API doesn't need special handling for quotes, they work natively
      searchQuery = searchQuery;
    }

    // Build subreddit scope
    let subredditScope = 'all';
    if (params.subreddits && params.subreddits !== 'all') {
      subredditScope = params.subreddits.replace(/,/g, '+');
    }

    // Build time filter
    let timeFilter = params.timeRange;
    if (params.timeRange === 'custom') {
      // For custom ranges, we'll use 'all' and filter client-side
      timeFilter = 'all';
    }

    // Calculate pagination
    const after = params.page > 1 ? `t3_${generateMockAfter(params.page)}` : undefined;

    // Reddit API endpoint
    const redditUrl = new URL(`https://www.reddit.com/r/${subredditScope}/search.json`);
    redditUrl.searchParams.set('q', searchQuery);
    redditUrl.searchParams.set('restrict_sr', subredditScope === 'all' ? 'off' : 'on');
    redditUrl.searchParams.set('sort', params.sort);
    redditUrl.searchParams.set('t', timeFilter === 'custom' ? 'all' : timeFilter);
    redditUrl.searchParams.set('limit', params.perPage.toString());
    if (after) {
      redditUrl.searchParams.set('after', after);
    }

    // Make request to Reddit API
    const response = await fetch(redditUrl.toString(), {
      headers: {
        'User-Agent': 'RedditKeywordTracker/1.0',
      },
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error('Reddit API rate limit exceeded. Please try again later.');
      }
      throw new Error(`Reddit API error: ${response.status}`);
    }

    const data = await response.json();

    // Parse results
    const posts: RedditPost[] = [];
    const children = data.data?.children || [];

    for (const child of children) {
      const post = child.data;

      // Filter by custom date range if needed
      if (params.timeRange === 'custom' && params.customStartDate && params.customEndDate) {
        const postTime = post.created_utc * 1000;
        const startTime = new Date(params.customStartDate).getTime();
        const endTime = new Date(params.customEndDate).getTime();

        if (postTime < startTime || postTime > endTime) {
          continue;
        }
      }

      // Create snippet from selftext or body
      const text = post.selftext || post.body || '';
      const snippet = text.length > 200
        ? text.substring(0, 200) + '...'
        : text || '(No text content)';

      posts.push({
        id: post.id,
        title: post.title || '(Comment)',
        subreddit: post.subreddit,
        author: post.author,
        timestamp: post.created_utc * 1000,
        score: post.score || 0,
        snippet: snippet,
        url: `https://www.reddit.com${post.permalink}`,
        type: post.title ? 'post' : 'comment',
        commentBody: post.body,
      });
    }

    // Calculate pagination info
    const totalResults = posts.length; // Reddit doesn't provide total count
    const hasMore = data.data?.after != null;
    const totalPages = hasMore ? params.page + 1 : params.page;

    return {
      results: posts,
      totalResults,
      currentPage: params.page,
      totalPages,
      hasNextPage: hasMore,
      hasPreviousPage: params.page > 1,
    };
  } catch (error) {
    console.error('Reddit API error:', error);

    if (error instanceof Error) {
      return {
        results: [],
        totalResults: 0,
        currentPage: params.page,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
        error: error.message,
      };
    }

    return {
      results: [],
      totalResults: 0,
      currentPage: params.page,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
      error: 'An unexpected error occurred',
    };
  }
}

// Helper function to generate mock pagination tokens
function generateMockAfter(page: number): string {
  // This is a simplified approach - in production, you'd store the actual 'after' tokens
  return `page_${page - 1}`;
}
