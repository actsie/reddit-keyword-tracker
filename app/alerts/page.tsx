'use client';

import { useEffect, useState } from 'react';
import { Alert as AlertType } from '@/lib/alert-types';
import { formatFrequency, formatNextRun, formatLastDelivered, formatDeliveryChannels } from '@/lib/alert-utils';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import Link from 'next/link';
import { Play, Pause, Trash2, Edit, Plus, Loader2 } from 'lucide-react';

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/alerts');
      if (!response.ok) throw new Error('Failed to fetch alerts');
      const data = await response.json();
      setAlerts(data.alerts || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load alerts');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleStatus = async (alert: AlertType) => {
    setTogglingId(alert.id);
    const newStatus = alert.status === 'active' ? 'paused' : 'active';

    try {
      const response = await fetch(`/api/alerts/${alert.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) throw new Error('Failed to update alert');

      await fetchAlerts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update alert');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this alert? This action cannot be undone.')) {
      return;
    }

    setDeletingId(id);
    try {
      const response = await fetch(`/api/alerts/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete alert');

      await fetchAlerts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete alert');
    } finally {
      setDeletingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 px-4">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Alerts</h1>
            <p className="text-gray-600 mt-1">
              Manage your Reddit search alerts
            </p>
          </div>
          <Link href="/alerts/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Alert
            </Button>
          </Link>
        </div>

        {/* Error Message */}
        {error && (
          <Alert variant="destructive">
            <p>{error}</p>
          </Alert>
        )}

        {/* Alerts List */}
        {alerts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">No alerts yet</p>
            <Link href="/alerts/new">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Alert
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-4">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="border rounded-lg p-6 hover:shadow-md transition-shadow bg-white"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    {/* Alert Name and Status */}
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold">{alert.name}</h3>
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          alert.status === 'active'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {alert.status}
                      </span>
                    </div>

                    {/* Query */}
                    <p className="text-gray-700 mb-3">
                      Query: <span className="font-mono bg-gray-100 px-2 py-0.5 rounded">{alert.query}</span>
                    </p>

                    {/* Subreddits */}
                    <p className="text-sm text-gray-600 mb-2">
                      {alert.isAllSubreddits
                        ? 'All of Reddit'
                        : alert.subreddits.length > 0
                        ? `r/${alert.subreddits.join(', r/')}`
                        : 'All of Reddit'}
                    </p>

                    {/* Info Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
                      <div>
                        <p className="text-gray-500 font-medium">Frequency</p>
                        <p className="text-gray-900">{formatFrequency(alert.frequency)}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-medium">Next Run</p>
                        <p className="text-gray-900">
                          {alert.nextRunAt ? formatNextRun(alert.nextRunAt) : 'Paused'}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-medium">Last Delivered</p>
                        <p className="text-gray-900">
                          {alert.lastDeliveredAt ? formatLastDelivered(alert.lastDeliveredAt) : 'Never'}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-medium">Channels</p>
                        <p className="text-gray-900">{formatDeliveryChannels(alert.deliveryConfig)}</p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleStatus(alert)}
                      disabled={togglingId === alert.id}
                    >
                      {togglingId === alert.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : alert.status === 'active' ? (
                        <>
                          <Pause className="h-4 w-4 mr-1" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 mr-1" />
                          Resume
                        </>
                      )}
                    </Button>
                    <Link href={`/alerts/${alert.id}/edit`}>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(alert.id)}
                      disabled={deletingId === alert.id}
                    >
                      {deletingId === alert.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Back to Home */}
        <div className="pt-4">
          <Link href="/">
            <Button variant="outline">Back to Search</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
