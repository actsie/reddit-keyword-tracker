'use client';

import { AlertCircle, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface ErrorStateProps {
  error: string;
  onRetry?: () => void;
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const isRateLimit = error.toLowerCase().includes('rate limit');
  const isNetworkError = error.toLowerCase().includes('network') ||
                        error.toLowerCase().includes('fetch');

  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>
        {isRateLimit
          ? 'Rate Limit Exceeded'
          : isNetworkError
          ? 'Network Error'
          : 'Search Error'}
      </AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{error}</p>
        {onRetry && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="mt-2"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}
