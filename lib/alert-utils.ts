import {
  Alert,
  AlertFrequency,
  CreateAlertInput,
  AlertValidationError,
  AlertDeliveryConfig,
} from './alert-types';

// Calculate next run time based on frequency
export function calculateNextRun(frequency: AlertFrequency, from: Date = new Date()): Date {
  const next = new Date(from);

  switch (frequency) {
    case 'hourly':
      next.setHours(next.getHours() + 1);
      break;
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
  }

  return next;
}

// Generate unique ID
export function generateId(): string {
  return `alert_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// Validate email format
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate webhook URL format
export function isValidWebhookUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// Validate alert input
export function validateAlertInput(input: Partial<CreateAlertInput>): AlertValidationError[] {
  const errors: AlertValidationError[] = [];

  // Validate name
  if (!input.name || input.name.trim().length === 0) {
    errors.push({ field: 'name', message: 'Alert name is required' });
  } else if (input.name.trim().length > 100) {
    errors.push({ field: 'name', message: 'Alert name must be 100 characters or less' });
  }

  // Validate query
  if (!input.query || input.query.trim().length === 0) {
    errors.push({ field: 'query', message: 'Search query is required' });
  } else if (input.query.trim().length > 512) {
    errors.push({ field: 'query', message: 'Search query must be 512 characters or less' });
  }

  // Validate frequency
  if (!input.frequency) {
    errors.push({ field: 'frequency', message: 'Frequency is required' });
  } else if (!['hourly', 'daily', 'weekly'].includes(input.frequency)) {
    errors.push({ field: 'frequency', message: 'Invalid frequency value' });
  }

  // Validate delivery config
  if (!input.deliveryConfig) {
    errors.push({ field: 'deliveryConfig', message: 'At least one delivery channel is required' });
  } else {
    const { channels, email, webhookUrl } = input.deliveryConfig;

    if (!channels || channels.length === 0) {
      errors.push({ field: 'channels', message: 'At least one delivery channel must be selected' });
    }

    if (channels?.includes('email')) {
      if (!email) {
        errors.push({ field: 'email', message: 'Email address is required for email delivery' });
      } else if (!isValidEmail(email)) {
        errors.push({ field: 'email', message: 'Invalid email address format' });
      }
    }

    if (channels?.includes('webhook')) {
      if (!webhookUrl) {
        errors.push({ field: 'webhookUrl', message: 'Webhook URL is required for webhook delivery' });
      } else if (!isValidWebhookUrl(webhookUrl)) {
        errors.push({ field: 'webhookUrl', message: 'Invalid webhook URL format (must be http:// or https://)' });
      }
    }
  }

  return errors;
}

// Format frequency for display
export function formatFrequency(frequency: AlertFrequency): string {
  const map = {
    hourly: 'Every hour',
    daily: 'Every day',
    weekly: 'Every week',
  };
  return map[frequency];
}

// Format next run time for display
export function formatNextRun(nextRunAt: string | null): string {
  if (!nextRunAt) return 'Paused';

  const date = new Date(nextRunAt);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs < 0) return 'Overdue';
  if (diffMins < 1) return 'In less than a minute';
  if (diffMins < 60) return `In ${diffMins} minute${diffMins !== 1 ? 's' : ''}`;
  if (diffHours < 24) return `In ${diffHours} hour${diffHours !== 1 ? 's' : ''}`;
  if (diffDays < 7) return `In ${diffDays} day${diffDays !== 1 ? 's' : ''}`;

  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

// Format last delivered time for display
export function formatLastDelivered(lastDeliveredAt: string | null): string {
  if (!lastDeliveredAt) return 'Never';

  const date = new Date(lastDeliveredAt);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;

  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

// Get delivery channel icons
export function getChannelIcon(channel: string): string {
  const icons: Record<string, string> = {
    email: '📧',
    'in-app': '🔔',
    webhook: '🔗',
  };
  return icons[channel] || '📬';
}

// Format delivery channels for display
export function formatDeliveryChannels(config: AlertDeliveryConfig): string {
  return config.channels.map(c => {
    if (c === 'email') return `Email (${config.email})`;
    if (c === 'webhook') return 'Webhook';
    if (c === 'in-app') return 'In-App';
    return c;
  }).join(', ');
}
