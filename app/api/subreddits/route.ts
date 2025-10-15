import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/lib/reddit-api';

// Cache for subreddit search results (in-memory, 5 minute TTL)
const searchCache = new Map<string, { data: SubredditSearchResult[]; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

interface SubredditSearchResult {
  name: string;
  displayName: string;
  subscribers: number;
  description: string;
}

export async function GET(request: NextRequest) {
  try {
    // Get client IP for rate limiting
    const clientIp = request.headers.get('x-forwarded-for') ||
                     request.headers.get('x-real-ip') ||
                     'unknown';

    // Check rate limit
    if (!checkRateLimit(clientIp)) {
      return NextResponse.json(
        {
          error: 'Rate limit exceeded. Please wait a moment before trying again.',
          subreddits: [],
        },
        { status: 429 }
      );
    }

    // Get search query
    const searchParams = request.nextUrl.searchParams;
    const query = searchParams.get('q')?.trim().toLowerCase();

    // Validate query
    if (!query || query.length < 2) {
      return NextResponse.json(
        {
          error: 'Search query must be at least 2 characters',
          subreddits: [],
        },
        { status: 400 }
      );
    }

    // Sanitize query to prevent injection
    const sanitizedQuery = query.replace(/[^a-z0-9_]/g, '');
    if (sanitizedQuery.length < 2) {
      return NextResponse.json(
        {
          error: 'Invalid search query',
          subreddits: [],
        },
        { status: 400 }
      );
    }

    // Check cache
    const cacheKey = sanitizedQuery;
    const cached = searchCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return NextResponse.json({
        subreddits: cached.data,
        fromCache: true,
      });
    }

    // Fetch from Reddit's search API
    const searchUrl = `https://www.reddit.com/subreddits/search.json?q=${encodeURIComponent(sanitizedQuery)}&limit=10&raw_json=1`;

    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Reddit Keyword Tracker/1.0',
      },
    });

    if (!response.ok) {
      if (response.status === 429) {
        return NextResponse.json(
          {
            error: 'Reddit API rate limit reached. Please try again in a moment.',
            subreddits: [],
            retryAfter: response.headers.get('retry-after') || '60',
          },
          { status: 429 }
        );
      }

      throw new Error(`Reddit API returned ${response.status}`);
    }

    const data = await response.json();

    // Parse and format results
    const subreddits: SubredditSearchResult[] = data.data?.children
      ?.map((child: any) => ({
        name: child.data.display_name,
        displayName: child.data.display_name_prefixed,
        subscribers: child.data.subscribers || 0,
        description: child.data.public_description || child.data.description || '',
      }))
      ?.filter((sub: SubredditSearchResult) => sub.name && sub.subscribers > 0)
      || [];

    // Cache the results
    searchCache.set(cacheKey, {
      data: subreddits,
      timestamp: Date.now(),
    });

    // Clean up old cache entries (simple cleanup strategy)
    if (searchCache.size > 100) {
      const now = Date.now();
      for (const [key, value] of searchCache.entries()) {
        if (now - value.timestamp > CACHE_TTL) {
          searchCache.delete(key);
        }
      }
    }

    return NextResponse.json({
      subreddits,
      fromCache: false,
    });
  } catch (error) {
    console.error('Subreddit search API error:', error);

    return NextResponse.json(
      {
        error: 'Failed to search subreddits. Please try again.',
        subreddits: [],
      },
      { status: 500 }
    );
  }
}
