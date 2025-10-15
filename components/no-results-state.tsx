'use client';

import { SearchX } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export function NoResultsState() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <SearchX className="h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">No Results Found</h3>
        <p className="text-sm text-muted-foreground max-w-md">
          We couldn&apos;t find any posts or comments matching your search criteria.
          Try adjusting your keywords, time range, or subreddit filters.
        </p>
      </CardContent>
    </Card>
  );
}
