export type TimeRange = 'hour' | 'day' | 'week' | 'month' | 'year' | 'all' | 'custom';
export type SortOption = 'relevance' | 'new' | 'top';

export interface SearchParams {
  query: string;
  subreddits?: string;
  timeRange: TimeRange;
  customStartDate?: string;
  customEndDate?: string;
  sort: SortOption;
  page: number;
  perPage: number;
}

export interface RedditPost {
  id: string;
  title: string;
  subreddit: string;
  author: string;
  timestamp: number;
  score: number;
  snippet: string;
  url: string;
  type: 'post' | 'comment';
  commentBody?: string;
}

export interface SearchResponse {
  results: RedditPost[];
  totalResults: number;
  currentPage: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  error?: string;
}

export interface ValidationError {
  field: string;
  message: string;
}
