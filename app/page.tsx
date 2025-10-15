'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SearchForm, SearchFormData } from '@/components/search-form';
import { SearchResults } from '@/components/search-results';
import { LoadingState } from '@/components/loading-state';
import { ErrorState } from '@/components/error-state';
import { NoResultsState } from '@/components/no-results-state';
import { NotificationCenter } from '@/components/notification-center';
import { SearchResponse } from '@/lib/types';
import { Bell } from 'lucide-react';

function SearchPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchResults, setSearchResults] = useState<SearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  // Parse initial values from URL
  const getInitialFormValues = useCallback((): Partial<SearchFormData> => {
    return {
      query: searchParams.get('q') || '',
      subreddits: searchParams.get('sr') || 'all',
      timeRange: (searchParams.get('t') as SearchFormData['timeRange']) || 'all',
      customStartDate: searchParams.get('start') || undefined,
      customEndDate: searchParams.get('end') || undefined,
      sort: (searchParams.get('sort') as SearchFormData['sort']) || 'relevance',
      perPage: parseInt(searchParams.get('limit') || '25', 10),
    };
  }, [searchParams]);

  const getCurrentPage = useCallback((): number => {
    return parseInt(searchParams.get('page') || '1', 10);
  }, [searchParams]);

  // Update URL with search parameters
  const updateURL = (formData: SearchFormData, page: number = 1) => {
    const params = new URLSearchParams();

    params.set('q', formData.query);
    params.set('sr', formData.subreddits);
    params.set('t', formData.timeRange);
    params.set('sort', formData.sort);
    params.set('limit', formData.perPage.toString());
    params.set('page', page.toString());

    if (formData.timeRange === 'custom' && formData.customStartDate && formData.customEndDate) {
      params.set('start', formData.customStartDate);
      params.set('end', formData.customEndDate);
    }

    router.push(`?${params.toString()}`, { scroll: false });
  };

  // Perform search
  const performSearch = async (formData: SearchFormData, page: number = 1) => {
    setIsLoading(true);
    setError(null);
    setHasSearched(true);

    // Update URL
    updateURL(formData, page);

    try {
      const params = new URLSearchParams({
        query: formData.query,
        subreddits: formData.subreddits,
        timeRange: formData.timeRange,
        sort: formData.sort,
        page: page.toString(),
        perPage: formData.perPage.toString(),
      });

      if (formData.timeRange === 'custom' && formData.customStartDate && formData.customEndDate) {
        params.set('customStartDate', formData.customStartDate);
        params.set('customEndDate', formData.customEndDate);
      }

      const response = await fetch(`/api/search?${params.toString()}`);
      const data: SearchResponse = await response.json();

      if (response.status === 429) {
        setError(data.error || 'Rate limit exceeded. Please wait a moment before trying again.');
        setSearchResults(null);
      } else if (!response.ok) {
        setError(data.error || 'An error occurred while searching. Please try again.');
        setSearchResults(null);
      } else if (data.error) {
        setError(data.error);
        setSearchResults(null);
      } else {
        setSearchResults(data);
        setError(null);
      }
    } catch (err) {
      console.error('Search error:', err);
      setError('A network error occurred. Please check your connection and try again.');
      setSearchResults(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle search form submission
  const handleSearch = (formData: SearchFormData) => {
    performSearch(formData, 1);
  };

  // Handle page change
  const handlePageChange = (page: number) => {
    const formData = getInitialFormValues();
    if (formData.query) {
      performSearch(formData as SearchFormData, page);
    }
  };

  // Handle retry
  const handleRetry = () => {
    const formData = getInitialFormValues();
    const page = getCurrentPage();
    if (formData.query) {
      performSearch(formData as SearchFormData, page);
    }
  };

  // Load results from URL on mount
  useEffect(() => {
    const query = searchParams.get('q');
    if (query) {
      const formData = getInitialFormValues();
      const page = getCurrentPage();
      performSearch(formData as SearchFormData, page);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run on mount

  return (
    <main className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <div className="container max-w-6xl mx-auto px-4 py-8 space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex-1"></div>
            <div className="flex-1 text-center">
              <h1 className="text-4xl font-bold tracking-tight">
                Reddit Keyword Tracker
              </h1>
            </div>
            <div className="flex-1 flex justify-end gap-2">
              <NotificationCenter />
              <Link href="/alerts">
                <Button variant="outline">
                  <Bell className="h-4 w-4 mr-2" />
                  Alerts
                </Button>
              </Link>
            </div>
          </div>
          <p className="text-muted-foreground">
            Search and track keywords across Reddit with advanced filtering
          </p>
        </div>

        {/* Search Form */}
        <Card>
          <CardHeader>
            <CardTitle>Search Parameters</CardTitle>
            <CardDescription>
              Configure your search with keywords, subreddit filters, time ranges, and sorting options
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SearchForm
              onSearch={handleSearch}
              isLoading={isLoading}
              initialValues={getInitialFormValues()}
            />
          </CardContent>
        </Card>

        {/* Results Section */}
        {isLoading && <LoadingState />}

        {error && !isLoading && (
          <ErrorState error={error} onRetry={handleRetry} />
        )}

        {!isLoading && !error && searchResults && searchResults.results.length === 0 && hasSearched && (
          <NoResultsState />
        )}

        {!isLoading && !error && searchResults && searchResults.results.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Search Results</CardTitle>
              <CardDescription>
                Found {searchResults.results.length} result{searchResults.results.length !== 1 ? 's' : ''} on this page
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SearchResults
                results={searchResults.results}
                currentPage={searchResults.currentPage}
                totalPages={searchResults.totalPages}
                hasNextPage={searchResults.hasNextPage}
                hasPreviousPage={searchResults.hasPreviousPage}
                onPageChange={handlePageChange}
                isLoading={isLoading}
              />
            </CardContent>
          </Card>
        )}

        {/* Instructions */}
        {!hasSearched && !isLoading && (
          <Card className="border-dashed">
            <CardContent className="pt-6">
              <div className="text-center space-y-4 text-muted-foreground">
                <p className="text-sm">
                  Enter your search criteria above to find posts and comments across Reddit.
                  You can use advanced filters to narrow down your results.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground">Keywords</p>
                    <p>Use quotes for exact phrase matching</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground">Subreddits</p>
                    <p>Search specific communities or all of Reddit</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground">Time Range</p>
                    <p>Filter by preset periods or custom dates</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<LoadingState />}>
      <SearchPage />
    </Suspense>
  );
}
