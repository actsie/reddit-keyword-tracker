'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, Loader2, AlertCircle, Users } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface SubredditOption {
  name: string;
  displayName: string;
  subscribers: number;
  description: string;
}

interface SubredditMultiSelectProps {
  value: { subreddits: string[]; isAll: boolean };
  onChange: (value: { subreddits: string[]; isAll: boolean }) => void;
  disabled?: boolean;
  maxSelections?: number;
}

export function SubredditMultiSelect({
  value,
  onChange,
  disabled = false,
  maxSelections = 10,
}: SubredditMultiSelectProps) {
  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState<SubredditOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [retryAfter, setRetryAfter] = useState<number | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const liveRegionRef = useRef<HTMLDivElement>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Fetch suggestions with debouncing
  const fetchSuggestions = useCallback(async (query: string) => {
    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Clear previous error
    setError(null);

    // Validate input
    if (query.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    // Check for invalid characters
    const sanitized = query.replace(/[^a-zA-Z0-9_]/g, '');
    if (sanitized.length < 2) {
      setValidationError('Subreddit names can only contain letters, numbers, and underscores');
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setValidationError(null);
    setIsLoading(true);
    setShowSuggestions(true);

    try {
      abortControllerRef.current = new AbortController();

      const response = await fetch(`/api/subreddits?q=${encodeURIComponent(sanitized)}`, {
        signal: abortControllerRef.current.signal,
      });

      if (response.status === 429) {
        const data = await response.json();
        const retrySeconds = parseInt(data.retryAfter || '60', 10);
        setRetryAfter(retrySeconds);
        setError('Rate limit reached. Please wait before searching again.');
        setSuggestions([]);
        announceToScreenReader('Rate limit reached. Please wait before searching again.');
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to fetch subreddits');
      }

      const data = await response.json();

      if (data.error) {
        setError(data.error);
        setSuggestions([]);
        announceToScreenReader(`Error: ${data.error}`);
      } else {
        setSuggestions(data.subreddits || []);
        setHighlightedIndex(-1);
        announceToScreenReader(`${data.subreddits?.length || 0} suggestions available`);
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Error fetching subreddits:', err);
        setError('Failed to load suggestions. Please try again.');
        setSuggestions([]);
        announceToScreenReader('Failed to load suggestions. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Debounced input handler
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (inputValue.trim()) {
      debounceTimerRef.current = setTimeout(() => {
        fetchSuggestions(inputValue.trim());
      }, 300);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
      setValidationError(null);
    }
  }, [inputValue, fetchSuggestions]);

  // Announce to screen readers
  const announceToScreenReader = (message: string) => {
    if (liveRegionRef.current) {
      liveRegionRef.current.textContent = message;
    }
  };

  // Handle suggestion selection
  const handleSelectSubreddit = (subreddit: SubredditOption) => {
    // Check if already selected
    if (value.subreddits.includes(subreddit.name)) {
      setValidationError('This subreddit is already selected');
      announceToScreenReader('This subreddit is already selected');
      return;
    }

    // Check max selections
    if (value.subreddits.length >= maxSelections) {
      setValidationError(`Maximum ${maxSelections} subreddits allowed`);
      announceToScreenReader(`Maximum ${maxSelections} subreddits allowed`);
      return;
    }

    // If "All of Reddit" was selected, deselect it
    const newValue = {
      subreddits: [...value.subreddits, subreddit.name],
      isAll: false,
    };

    onChange(newValue);
    setInputValue('');
    setSuggestions([]);
    setShowSuggestions(false);
    setValidationError(null);
    announceToScreenReader(`${subreddit.name} added to selection`);

    // Focus back on input
    inputRef.current?.focus();
  };

  // Handle "All of Reddit" selection
  const handleSelectAll = () => {
    onChange({
      subreddits: [],
      isAll: true,
    });
    setInputValue('');
    setSuggestions([]);
    setShowSuggestions(false);
    setValidationError(null);
    announceToScreenReader('All of Reddit selected');
    inputRef.current?.focus();
  };

  // Remove a subreddit
  const handleRemoveSubreddit = (subredditToRemove: string) => {
    const newValue = {
      subreddits: value.subreddits.filter(sub => sub !== subredditToRemove),
      isAll: value.isAll,
    };
    onChange(newValue);
    announceToScreenReader(`${subredditToRemove} removed from selection`);
  };

  // Deselect "All of Reddit"
  const handleDeselectAll = () => {
    onChange({
      subreddits: [],
      isAll: false,
    });
    announceToScreenReader('All of Reddit deselected');
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) {
      // Handle backspace when input is empty
      if (e.key === 'Backspace' && inputValue === '' && value.subreddits.length > 0) {
        e.preventDefault();
        const lastSubreddit = value.subreddits[value.subreddits.length - 1];
        handleRemoveSubreddit(lastSubreddit);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev =>
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;

      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : -1));
        break;

      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
          handleSelectSubreddit(suggestions[highlightedIndex]);
        }
        break;

      case 'Escape':
        e.preventDefault();
        setShowSuggestions(false);
        setSuggestions([]);
        setHighlightedIndex(-1);
        break;
    }
  };

  // Announce highlighted suggestion to screen readers
  useEffect(() => {
    if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
      const subreddit = suggestions[highlightedIndex];
      announceToScreenReader(
        `${subreddit.name}, ${formatSubscribers(subreddit.subscribers)} subscribers`
      );
    }
  }, [highlightedIndex, suggestions]);

  // Format subscriber count
  const formatSubscribers = (count: number): string => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Retry after rate limit
  const handleRetry = () => {
    setRetryAfter(null);
    setError(null);
    if (inputValue.trim().length >= 2) {
      fetchSuggestions(inputValue.trim());
    }
  };

  // Count down retry timer
  useEffect(() => {
    if (retryAfter === null) return;

    if (retryAfter <= 0) {
      setRetryAfter(null);
      return;
    }

    const timer = setTimeout(() => {
      setRetryAfter(retryAfter - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [retryAfter]);

  return (
    <div className="space-y-2">
      <Label htmlFor="subreddit-input">
        Subreddits
      </Label>

      {/* Selected subreddits display */}
      <div className="flex flex-wrap gap-2 mb-2">
        {/* "All of Reddit" chip */}
        {value.isAll && (
          <Badge
            variant="secondary"
            className="px-3 py-1.5 text-sm flex items-center gap-2"
          >
            <span>All of Reddit</span>
            <button
              type="button"
              onClick={handleDeselectAll}
              disabled={disabled}
              className="hover:bg-muted rounded-full p-0.5 focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label="Remove All of Reddit"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        )}

        {/* Individual subreddit chips */}
        {!value.isAll && value.subreddits.map((subreddit) => (
          <Badge
            key={subreddit}
            variant="secondary"
            className="px-3 py-1.5 text-sm flex items-center gap-2"
          >
            <span>r/{subreddit}</span>
            <button
              type="button"
              onClick={() => handleRemoveSubreddit(subreddit)}
              disabled={disabled}
              className="hover:bg-muted rounded-full p-0.5 focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label={`Remove ${subreddit}`}
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
      </div>

      {/* Input field */}
      <div className="relative">
        <Input
          ref={inputRef}
          id="subreddit-input"
          type="text"
          placeholder="Type to search subreddits..."
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (suggestions.length > 0) {
              setShowSuggestions(true);
            }
          }}
          disabled={disabled || value.isAll}
          className={cn(
            "pr-10",
            value.isAll && "bg-muted cursor-not-allowed"
          )}
          aria-expanded={showSuggestions}
          aria-autocomplete="list"
          aria-controls="subreddit-suggestions"
          aria-activedescendant={
            highlightedIndex >= 0 ? `suggestion-${highlightedIndex}` : undefined
          }
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />
        )}

        {/* Suggestions dropdown */}
        {showSuggestions && !value.isAll && (
          <div
            ref={suggestionsRef}
            id="subreddit-suggestions"
            role="listbox"
            className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-lg max-h-60 overflow-y-auto"
          >
            {/* "All of Reddit" option - always visible */}
            <div
              role="option"
              aria-selected={false}
              className={cn(
                "px-4 py-3 cursor-pointer hover:bg-accent transition-colors border-b",
                "focus:bg-accent focus:outline-none"
              )}
              onClick={handleSelectAll}
              onMouseEnter={() => setHighlightedIndex(-1)}
            >
              <div className="font-medium">All of Reddit</div>
              <div className="text-sm text-muted-foreground">
                Search across all subreddits
              </div>
            </div>

            {/* Subreddit suggestions */}
            {suggestions.length > 0 ? (
              suggestions.map((subreddit, index) => (
                <div
                  key={subreddit.name}
                  id={`suggestion-${index}`}
                  role="option"
                  aria-selected={highlightedIndex === index}
                  className={cn(
                    "px-4 py-3 cursor-pointer transition-colors",
                    "focus:bg-accent focus:outline-none",
                    highlightedIndex === index ? "bg-accent" : "hover:bg-accent"
                  )}
                  onClick={() => handleSelectSubreddit(subreddit)}
                  onMouseEnter={() => setHighlightedIndex(index)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="font-medium">r/{subreddit.name}</div>
                      {subreddit.description && (
                        <div className="text-sm text-muted-foreground truncate">
                          {subreddit.description}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground ml-2">
                      <Users className="h-3 w-3" />
                      <span>{formatSubscribers(subreddit.subscribers)}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              inputValue.length >= 2 && !isLoading && !error && (
                <div className="px-4 py-3 text-sm text-muted-foreground">
                  No subreddits found
                </div>
              )
            )}
          </div>
        )}
      </div>

      {/* Validation error */}
      {validationError && (
        <Alert variant="destructive" className="py-2">
          <AlertDescription>{validationError}</AlertDescription>
        </Alert>
      )}

      {/* Network/API error with retry */}
      {error && (
        <Alert variant="destructive" className="py-2">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            {retryAfter !== null ? (
              <span className="text-sm">Retry in {retryAfter}s</span>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={handleRetry}
                className="ml-2"
              >
                Retry
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Help text */}
      <p className="text-sm text-muted-foreground">
        {value.isAll
          ? 'Searching all subreddits. Remove "All of Reddit" to select specific subreddits.'
          : `Type at least 2 characters to search. ${value.subreddits.length}/${maxSelections} selected.`}
      </p>

      {/* Screen reader live region */}
      <div
        ref={liveRegionRef}
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      />
    </div>
  );
}
