import { NextRequest, NextResponse } from 'next/server';
import { searchReddit, checkRateLimit } from '@/lib/reddit-api';
import { validateSearchParams, sanitizeInput, sanitizeSubredditList } from '@/lib/validation';
import { SearchParams } from '@/lib/types';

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
          results: [],
          totalResults: 0,
          currentPage: 1,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
        { status: 429 }
      );
    }

    // Parse and sanitize parameters
    const searchParams = request.nextUrl.searchParams;

    const params: SearchParams = {
      query: sanitizeInput(searchParams.get('query') || ''),
      subreddits: searchParams.get('subreddits')
        ? sanitizeSubredditList(searchParams.get('subreddits')!)
        : 'all',
      timeRange: (searchParams.get('timeRange') as SearchParams['timeRange']) || 'all',
      customStartDate: searchParams.get('customStartDate') || undefined,
      customEndDate: searchParams.get('customEndDate') || undefined,
      sort: (searchParams.get('sort') as SearchParams['sort']) || 'relevance',
      page: parseInt(searchParams.get('page') || '1', 10),
      perPage: Math.min(parseInt(searchParams.get('perPage') || '25', 10), 100),
    };

    // Validate parameters
    const validationErrors = validateSearchParams(params);
    if (validationErrors.length > 0) {
      return NextResponse.json(
        {
          error: validationErrors[0].message,
          validationErrors,
          results: [],
          totalResults: 0,
          currentPage: params.page,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
        { status: 400 }
      );
    }

    // Perform search
    const results = await searchReddit(params);

    return NextResponse.json(results);
  } catch (error) {
    console.error('Search API error:', error);

    return NextResponse.json(
      {
        error: 'An internal error occurred. Please try again.',
        results: [],
        totalResults: 0,
        currentPage: 1,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
      { status: 500 }
    );
  }
}
