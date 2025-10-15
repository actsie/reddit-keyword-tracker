'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertFrequency, DeliveryChannel, CreateAlertInput } from '@/lib/alert-types';
import { TimeRangeValue } from '@/components/time-range-selector';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Alert } from '@/components/ui/alert';
import { SubredditMultiSelect } from '@/components/subreddit-multi-select';
import { TimeRangeSelector } from '@/components/time-range-selector';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function NewAlertPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [subredditSelection, setSubredditSelection] = useState<{
    subreddits: string[];
    isAll: boolean;
  }>({
    subreddits: [],
    isAll: true,
  });
  const [timeRange, setTimeRange] = useState<TimeRangeValue>({
    preset: '30d',
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date().toISOString(),
  });
  const [frequency, setFrequency] = useState<AlertFrequency>('daily');
  const [selectedChannels, setSelectedChannels] = useState<DeliveryChannel[]>(['in-app']);
  const [email, setEmail] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');

  const handleChannelToggle = (channel: DeliveryChannel) => {
    setSelectedChannels((prev) =>
      prev.includes(channel) ? prev.filter((c) => c !== channel) : [...prev, channel]
    );
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!name.trim()) {
      newErrors.name = 'Alert name is required';
    }

    if (!query.trim()) {
      newErrors.query = 'Search query is required';
    }

    if (selectedChannels.length === 0) {
      newErrors.channels = 'Select at least one delivery channel';
    }

    if (selectedChannels.includes('email') && !email.trim()) {
      newErrors.email = 'Email address is required for email notifications';
    }

    if (selectedChannels.includes('email') && email.trim() && !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      newErrors.email = 'Invalid email address format';
    }

    if (selectedChannels.includes('webhook') && !webhookUrl.trim()) {
      newErrors.webhookUrl = 'Webhook URL is required for webhook notifications';
    }

    if (selectedChannels.includes('webhook') && webhookUrl.trim() && !webhookUrl.match(/^https?:\/\/.+/)) {
      newErrors.webhookUrl = 'Invalid webhook URL format (must start with http:// or https://)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: CreateAlertInput = {
        name: name.trim(),
        query: query.trim(),
        subreddits: subredditSelection.subreddits,
        isAllSubreddits: subredditSelection.isAll,
        timeRange,
        frequency,
        deliveryConfig: {
          channels: selectedChannels,
          ...(selectedChannels.includes('email') && { email: email.trim() }),
          ...(selectedChannels.includes('webhook') && { webhookUrl: webhookUrl.trim() }),
        },
      };

      const response = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.validationErrors) {
          const validationErrors: Record<string, string> = {};
          data.validationErrors.forEach((err: { field: string; message: string }) => {
            validationErrors[err.field] = err.message;
          });
          setErrors(validationErrors);
        }
        throw new Error(data.error || 'Failed to create alert');
      }

      router.push('/alerts');
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to create alert');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-3xl">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div>
          <Link href="/alerts">
            <Button variant="ghost" size="sm" className="mb-2">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Alerts
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">Create Alert</h1>
          <p className="text-gray-600 mt-1">
            Set up a new alert to receive notifications for Reddit searches
          </p>
        </div>

        {/* API Error */}
        {apiError && (
          <Alert variant="destructive">
            <p>{apiError}</p>
          </Alert>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6 bg-white border rounded-lg p-6">
          {/* Alert Name */}
          <div>
            <Label htmlFor="name" className="required">
              Alert Name
            </Label>
            <Input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., AI News Daily"
              className={errors.name ? 'border-red-500' : ''}
            />
            {errors.name && <p className="text-sm text-red-500 mt-1">{errors.name}</p>}
          </div>

          {/* Search Query */}
          <div>
            <Label htmlFor="query" className="required">
              Search Query
            </Label>
            <Input
              id="query"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='e.g., "artificial intelligence" OR machine learning'
              className={errors.query ? 'border-red-500' : ''}
            />
            {errors.query && <p className="text-sm text-red-500 mt-1">{errors.query}</p>}
            <p className="text-sm text-gray-500 mt-1">
              Use quotes for exact phrases, OR/AND for operators
            </p>
          </div>

          {/* Subreddits */}
          <div>
            <Label>Subreddits</Label>
            <SubredditMultiSelect
              value={subredditSelection}
              onChange={setSubredditSelection}
              disabled={isSubmitting}
              maxSelections={10}
            />
          </div>

          {/* Time Range */}
          <div>
            <Label>Time Range</Label>
            <TimeRangeSelector
              value={timeRange}
              onChange={setTimeRange}
              disabled={isSubmitting}
              showLabel={true}
            />
          </div>

          {/* Frequency */}
          <div>
            <Label htmlFor="frequency" className="required">
              Frequency
            </Label>
            <select
              id="frequency"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as AlertFrequency)}
              className="w-full px-3 py-2 border rounded-md"
            >
              <option value="hourly">Every Hour</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
            </select>
            <p className="text-sm text-gray-500 mt-1">
              How often you want to receive alert notifications
            </p>
          </div>

          {/* Delivery Channels */}
          <div>
            <Label className="required">Delivery Channels</Label>
            <div className="space-y-2 mt-2">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedChannels.includes('in-app')}
                  onChange={() => handleChannelToggle('in-app')}
                  className="rounded"
                />
                <span>In-App Notifications</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedChannels.includes('email')}
                  onChange={() => handleChannelToggle('email')}
                  className="rounded"
                />
                <span>Email</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedChannels.includes('webhook')}
                  onChange={() => handleChannelToggle('webhook')}
                  className="rounded"
                />
                <span>Webhook</span>
              </label>
            </div>
            {errors.channels && <p className="text-sm text-red-500 mt-1">{errors.channels}</p>}
          </div>

          {/* Email Configuration */}
          {selectedChannels.includes('email') && (
            <div className="pl-6 border-l-2 border-gray-200">
              <Label htmlFor="email" className="required">
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className={errors.email ? 'border-red-500' : ''}
              />
              {errors.email && <p className="text-sm text-red-500 mt-1">{errors.email}</p>}
            </div>
          )}

          {/* Webhook Configuration */}
          {selectedChannels.includes('webhook') && (
            <div className="pl-6 border-l-2 border-gray-200">
              <Label htmlFor="webhookUrl" className="required">
                Webhook URL
              </Label>
              <Input
                id="webhookUrl"
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://your-app.com/webhook"
                className={errors.webhookUrl ? 'border-red-500' : ''}
              />
              {errors.webhookUrl && <p className="text-sm text-red-500 mt-1">{errors.webhookUrl}</p>}
              <p className="text-sm text-gray-500 mt-1">
                POST requests will be sent to this URL when alerts trigger
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Alert'
              )}
            </Button>
            <Link href="/alerts">
              <Button type="button" variant="outline" disabled={isSubmitting}>
                Cancel
              </Button>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
