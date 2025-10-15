'use client';

import { useState, useEffect } from 'react';
import { Calendar, Clock, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

export type TimeRangePreset = '24h' | '7d' | '30d' | 'custom';

export interface TimeRangeValue {
  preset: TimeRangePreset;
  startDate: string; // ISO 8601 datetime string
  endDate: string;   // ISO 8601 datetime string
}

interface TimeRangeSelectorProps {
  value: TimeRangeValue;
  onChange: (value: TimeRangeValue) => void;
  disabled?: boolean;
  showLabel?: boolean;
}

export function TimeRangeSelector({
  value,
  onChange,
  disabled = false,
  showLabel = true,
}: TimeRangeSelectorProps) {
  const [errors, setErrors] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  // Get human-readable label for current selection
  const getLabel = (): string => {
    if (value.preset === 'custom') {
      const start = new Date(value.startDate);
      const end = new Date(value.endDate);
      return `${formatDateTime(start)} to ${formatDateTime(end)}`;
    }

    switch (value.preset) {
      case '24h':
        return 'Last 24 hours';
      case '7d':
        return 'Last 7 days';
      case '30d':
        return 'Last 30 days';
      default:
        return 'Select a time range';
    }
  };

  const formatDateTime = (date: Date): string => {
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  // Calculate preset date range
  const getPresetRange = (preset: TimeRangePreset): { start: Date; end: Date } | null => {
    if (preset === 'custom') return null;

    const end = new Date();
    const start = new Date();

    switch (preset) {
      case '24h':
        start.setHours(start.getHours() - 24);
        break;
      case '7d':
        start.setDate(start.getDate() - 7);
        break;
      case '30d':
        start.setDate(start.getDate() - 30);
        break;
    }

    return { start, end };
  };

  // Handle preset button click
  const handlePresetClick = (preset: TimeRangePreset) => {
    if (preset === 'custom') {
      // Initialize with last 24h when switching to custom
      const range = getPresetRange('24h');
      if (range) {
        onChange({
          preset: 'custom',
          startDate: range.start.toISOString(),
          endDate: range.end.toISOString(),
        });
      }
    } else {
      const range = getPresetRange(preset);
      if (range) {
        onChange({
          preset,
          startDate: range.start.toISOString(),
          endDate: range.end.toISOString(),
        });
      }
    }
    setErrors(null);
    setWarning(null);
  };

  // Validate custom date range
  const validateRange = (startDate: string, endDate: string): boolean => {
    setErrors(null);
    setWarning(null);

    if (!startDate || !endDate) {
      setErrors('Both start and end dates are required');
      return false;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    const now = new Date();

    // Check if dates are valid
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      setErrors('Invalid date format');
      return false;
    }

    // Check start <= end
    if (start > end) {
      setErrors('Start date must be before or equal to end date');
      return false;
    }

    // Check end date not in future
    if (end > now) {
      setErrors('End date cannot be in the future');
      return false;
    }

    // Calculate range in various units
    const diffMs = end.getTime() - start.getTime();
    const diffMinutes = diffMs / (1000 * 60);
    const diffDays = diffMs / (1000 * 60 * 60 * 24);

    // Check maximum range (365 days)
    if (diffDays > 365) {
      setErrors('Date range cannot exceed 365 days');
      return false;
    }

    // Warn about very small ranges (under 1 minute)
    if (diffMinutes < 1) {
      setWarning('Time range is less than 1 minute. Results may be limited.');
    }

    return true;
  };

  // Handle custom date changes
  const handleStartDateChange = (newStartDate: string) => {
    const isValid = validateRange(newStartDate, value.endDate);
    onChange({
      preset: 'custom',
      startDate: newStartDate,
      endDate: value.endDate,
    });
  };

  const handleEndDateChange = (newEndDate: string) => {
    const isValid = validateRange(value.startDate, newEndDate);
    onChange({
      preset: 'custom',
      startDate: value.startDate,
      endDate: newEndDate,
    });
  };

  // Validate on mount and when dates change
  useEffect(() => {
    if (value.preset === 'custom') {
      validateRange(value.startDate, value.endDate);
    }
  }, [value.startDate, value.endDate, value.preset]);

  // Get max datetime for end date (now)
  const getMaxDateTime = (): string => {
    const now = new Date();
    // Format as datetime-local input expects (YYYY-MM-DDTHH:mm)
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  // Convert ISO string to datetime-local format
  const toDateTimeLocal = (isoString: string): string => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  return (
    <div className="space-y-4">
      <div>
        <Label>Time Range</Label>
        {showLabel && (
          <p className="text-sm text-muted-foreground mt-1">
            {getLabel()}
          </p>
        )}
      </div>

      {/* Preset Buttons */}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant={value.preset === '24h' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handlePresetClick('24h')}
          disabled={disabled}
          className={cn(
            'transition-all',
            value.preset === '24h' && 'ring-2 ring-ring ring-offset-2'
          )}
        >
          <Clock className="h-4 w-4 mr-2" />
          24h
        </Button>
        <Button
          type="button"
          variant={value.preset === '7d' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handlePresetClick('7d')}
          disabled={disabled}
          className={cn(
            'transition-all',
            value.preset === '7d' && 'ring-2 ring-ring ring-offset-2'
          )}
        >
          <Calendar className="h-4 w-4 mr-2" />
          7d
        </Button>
        <Button
          type="button"
          variant={value.preset === '30d' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handlePresetClick('30d')}
          disabled={disabled}
          className={cn(
            'transition-all',
            value.preset === '30d' && 'ring-2 ring-ring ring-offset-2'
          )}
        >
          <Calendar className="h-4 w-4 mr-2" />
          30d
        </Button>
        <Button
          type="button"
          variant={value.preset === 'custom' ? 'default' : 'outline'}
          size="sm"
          onClick={() => handlePresetClick('custom')}
          disabled={disabled}
          className={cn(
            'transition-all',
            value.preset === 'custom' && 'ring-2 ring-ring ring-offset-2'
          )}
        >
          <Calendar className="h-4 w-4 mr-2" />
          Custom
        </Button>
      </div>

      {/* Custom Date Range Inputs */}
      {value.preset === 'custom' && (
        <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDateTime">Start Date & Time</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="startDateTime"
                  type="datetime-local"
                  value={toDateTimeLocal(value.startDate)}
                  onChange={(e) => {
                    if (e.target.value) {
                      const isoString = new Date(e.target.value).toISOString();
                      handleStartDateChange(isoString);
                    }
                  }}
                  className="pl-10"
                  disabled={disabled}
                  max={getMaxDateTime()}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDateTime">End Date & Time</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="endDateTime"
                  type="datetime-local"
                  value={toDateTimeLocal(value.endDate)}
                  onChange={(e) => {
                    if (e.target.value) {
                      const isoString = new Date(e.target.value).toISOString();
                      handleEndDateChange(isoString);
                    }
                  }}
                  className="pl-10"
                  disabled={disabled}
                  max={getMaxDateTime()}
                />
              </div>
            </div>
          </div>

          {/* Validation Errors */}
          {errors && (
            <Alert variant="destructive" className="py-2">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{errors}</AlertDescription>
            </Alert>
          )}

          {/* Warnings */}
          {warning && !errors && (
            <Alert className="py-2 border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20">
              <AlertCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-500" />
              <AlertDescription className="text-yellow-800 dark:text-yellow-200">
                {warning}
              </AlertDescription>
            </Alert>
          )}

          <p className="text-xs text-muted-foreground">
            Maximum range: 365 days. End date cannot be in the future.
          </p>
        </div>
      )}
    </div>
  );
}
