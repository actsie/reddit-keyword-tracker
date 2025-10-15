import { TimeRangeValue } from '@/components/time-range-selector';

export type AlertFrequency = 'hourly' | 'daily' | 'weekly';
export type AlertStatus = 'active' | 'paused';
export type DeliveryChannel = 'email' | 'in-app' | 'webhook';

export interface AlertDeliveryConfig {
  channels: DeliveryChannel[];
  email?: string;
  webhookUrl?: string;
}

export interface Alert {
  id: string;
  name: string;
  query: string;
  subreddits: string[]; // Array of subreddit names, empty array means "all"
  isAllSubreddits: boolean;
  timeRange: TimeRangeValue;
  frequency: AlertFrequency;
  deliveryConfig: AlertDeliveryConfig;
  status: AlertStatus;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  nextRunAt: string | null; // ISO 8601, null if paused
  lastDeliveredAt: string | null; // ISO 8601
  lastRunStatus?: 'success' | 'error';
  lastRunError?: string;
}

export interface CreateAlertInput {
  name: string;
  query: string;
  subreddits: string[];
  isAllSubreddits: boolean;
  timeRange: TimeRangeValue;
  frequency: AlertFrequency;
  deliveryConfig: AlertDeliveryConfig;
}

export interface UpdateAlertInput extends Partial<CreateAlertInput> {
  id: string;
  status?: AlertStatus;
}

export interface AlertNotification {
  id: string;
  alertId: string;
  alertName: string;
  message: string;
  resultCount: number;
  createdAt: string; // ISO 8601
  read: boolean;
}

export interface AlertValidationError {
  field: string;
  message: string;
}
