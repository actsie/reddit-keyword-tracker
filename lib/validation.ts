import { SearchParams, ValidationError } from './types';

export function validateSearchParams(params: Partial<SearchParams>): ValidationError[] {
  const errors: ValidationError[] = [];

  // Validate query
  if (!params.query || params.query.trim() === '') {
    errors.push({
      field: 'query',
      message: 'Search query cannot be empty',
    });
  } else if (params.query.length > 512) {
    errors.push({
      field: 'query',
      message: 'Search query is too long (max 512 characters)',
    });
  }

  // Validate subreddits format
  if (params.subreddits && params.subreddits !== 'all') {
    const subredditList = params.subreddits.split(',').map(s => s.trim());
    const invalidSubreddits = subredditList.filter(
      sub => !/^[a-zA-Z0-9_]{3,21}$/.test(sub)
    );

    if (invalidSubreddits.length > 0) {
      errors.push({
        field: 'subreddits',
        message: `Invalid subreddit format: ${invalidSubreddits.join(', ')}. Subreddits must be 3-21 characters and contain only letters, numbers, and underscores.`,
      });
    }

    if (subredditList.length > 10) {
      errors.push({
        field: 'subreddits',
        message: 'Maximum 10 subreddits allowed',
      });
    }
  }

  // Validate custom date range
  if (params.timeRange === 'custom') {
    if (!params.customStartDate || !params.customEndDate) {
      errors.push({
        field: 'customDateRange',
        message: 'Both start and end dates are required for custom range',
      });
    } else {
      const startDate = new Date(params.customStartDate);
      const endDate = new Date(params.customEndDate);
      const now = new Date();

      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        errors.push({
          field: 'customDateRange',
          message: 'Invalid date format',
        });
      } else if (startDate > endDate) {
        errors.push({
          field: 'customDateRange',
          message: 'Start date must be before or equal to end date',
        });
      } else if (endDate > now) {
        errors.push({
          field: 'customDateRange',
          message: 'End date cannot be in the future',
        });
      } else {
        // Max 1 year range
        const maxRangeDays = 365;
        const rangeDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        if (rangeDays > maxRangeDays) {
          errors.push({
            field: 'customDateRange',
            message: `Date range cannot exceed ${maxRangeDays} days`,
          });
        }
      }
    }
  }

  // Validate pagination
  if (params.perPage) {
    if (params.perPage < 10 || params.perPage > 100) {
      errors.push({
        field: 'perPage',
        message: 'Results per page must be between 10 and 100',
      });
    }
  }

  if (params.page && params.page < 1) {
    errors.push({
      field: 'page',
      message: 'Page number must be at least 1',
    });
  }

  return errors;
}

export function sanitizeInput(input: string): string {
  // Remove potentially dangerous characters while preserving search functionality
  return input
    .replace(/[<>]/g, '') // Remove HTML tags
    .replace(/[{}]/g, '') // Remove curly braces
    .trim();
}

export function sanitizeSubredditList(subreddits: string): string {
  return subreddits
    .split(',')
    .map(s => s.trim().replace(/[^a-zA-Z0-9_]/g, ''))
    .filter(s => s.length >= 3 && s.length <= 21)
    .join(',');
}
