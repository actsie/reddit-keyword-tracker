'use client';

import { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { SubredditMultiSelect } from '@/components/subreddit-multi-select';
import { TimeRangeSelector, type TimeRangePreset } from '@/components/time-range-selector';
import { TimeRange, SortOption } from '@/lib/types';

interface SearchFormProps {
  onSearch: (params: SearchFormData) => void;
  isLoading?: boolean;
  initialValues?: Partial<SearchFormData>;
}

export interface SearchFormData {
  query: string;
  subreddits: string;
  timeRange: TimeRange;
  customStartDate?: string;
  customEndDate?: string;
  sort: SortOption;
  perPage: number;
}

export function SearchForm({ onSearch, isLoading = false, initialValues }: SearchFormProps) {
  const [query, setQuery] = useState(initialValues?.query || '');

  // Parse initial subreddit values
  const parseInitialSubreddits = () => {
    const initial = initialValues?.subreddits || 'all';
    if (initial === 'all') {
      return { subreddits: [], isAll: true };
    }
    return {
      subreddits: initial.split(',').map(s => s.trim()).filter(Boolean),
      isAll: false,
    };
  };

  const [subredditSelection, setSubredditSelection] = useState(parseInitialSubreddits());

  // Parse initial time range values
  const parseInitialTimeRange = () => {
    const timeRange = initialValues?.timeRange || 'all';
    let preset: TimeRangePreset = '24h'; // default

    // Map old time ranges to new presets
    if (timeRange === 'day' || timeRange === 'hour') {
      preset = '24h';
    } else if (timeRange === 'week') {
      preset = '7d';
    } else if (timeRange === 'month' || timeRange === 'year' || timeRange === 'all') {
      preset = '30d';
    } else if (timeRange === 'custom') {
      preset = 'custom';
    }

    // Calculate date range based on preset
    const end = new Date();
    const start = new Date();

    if (preset === '24h') {
      start.setHours(start.getHours() - 24);
    } else if (preset === '7d') {
      start.setDate(start.getDate() - 7);
    } else if (preset === '30d') {
      start.setDate(start.getDate() - 30);
    }

    return {
      preset,
      startDate: initialValues?.customStartDate || start.toISOString(),
      endDate: initialValues?.customEndDate || end.toISOString(),
    };
  };

  const [timeRangeValue, setTimeRangeValue] = useState(parseInitialTimeRange());
  const [sort, setSort] = useState<SortOption>(initialValues?.sort || 'relevance');
  const [perPage, setPerPage] = useState(initialValues?.perPage || 25);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);

  // Debounce query input
  useEffect(() => {
    if (!hasSubmitted) return;

    const timer = setTimeout(() => {
      validateForm();
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, timeRangeValue, hasSubmitted]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Validate query
    if (!query.trim()) {
      newErrors.query = 'Search query cannot be empty';
    } else if (query.length > 512) {
      newErrors.query = 'Search query is too long (max 512 characters)';
    }

    // Time range validation is now handled by TimeRangeSelector component

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);

    if (!validateForm()) {
      return;
    }

    // Convert subreddit selection to string format
    const subredditsString = subredditSelection.isAll
      ? 'all'
      : subredditSelection.subreddits.join(',') || 'all';

    // Map preset to old TimeRange format for backward compatibility
    let timeRange: TimeRange = 'day';
    if (timeRangeValue.preset === '24h') {
      timeRange = 'day';
    } else if (timeRangeValue.preset === '7d') {
      timeRange = 'week';
    } else if (timeRangeValue.preset === '30d') {
      timeRange = 'month';
    } else if (timeRangeValue.preset === 'custom') {
      timeRange = 'custom';
    }

    onSearch({
      query: query.trim(),
      subreddits: subredditsString,
      timeRange,
      customStartDate: timeRangeValue.startDate,
      customEndDate: timeRangeValue.endDate,
      sort,
      perPage,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Search Query */}
      <div className="space-y-2">
        <Label htmlFor="query">Search Query</Label>
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            id="query"
            type="text"
            placeholder='Enter keywords or "quoted phrases"'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-10"
            disabled={isLoading}
          />
        </div>
        {errors.query && (
          <Alert variant="destructive" className="py-2">
            <AlertDescription>{errors.query}</AlertDescription>
          </Alert>
        )}
        <p className="text-sm text-muted-foreground">
          Use quotes for exact phrases, e.g., &quot;machine learning&quot;
        </p>
      </div>

      {/* Subreddits */}
      <SubredditMultiSelect
        value={subredditSelection}
        onChange={setSubredditSelection}
        disabled={isLoading}
        maxSelections={10}
      />

      {/* Time Range */}
      <TimeRangeSelector
        value={timeRangeValue}
        onChange={setTimeRangeValue}
        disabled={isLoading}
        showLabel={true}
      />

      {/* Sort */}
      <div className="space-y-2">
        <Label htmlFor="sort">Sort By</Label>
        <Select
          value={sort}
          onValueChange={(value) => setSort(value as SortOption)}
          disabled={isLoading}
        >
          <SelectTrigger id="sort">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="relevance">Relevance</SelectItem>
            <SelectItem value="new">Newest First</SelectItem>
            <SelectItem value="top">Top Rated</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Results Per Page */}
      <div className="space-y-2">
        <Label htmlFor="perPage">Results Per Page</Label>
        <Select
          value={perPage.toString()}
          onValueChange={(value) => setPerPage(parseInt(value, 10))}
          disabled={isLoading}
        >
          <SelectTrigger id="perPage">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="10">10</SelectItem>
            <SelectItem value="25">25</SelectItem>
            <SelectItem value="50">50</SelectItem>
            <SelectItem value="100">100</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        className="w-full"
        disabled={isLoading}
      >
        {isLoading ? 'Searching...' : 'Search Reddit'}
      </Button>
    </form>
  );
}
