import { DeliveryChannel } from './alert-types';

export type DeliveryStatus = 'pending' | 'sent' | 'failed' | 'retrying';

export interface DeliveryLog {
  id: string;
  alertId: string;
  channel: DeliveryChannel;
  status: DeliveryStatus;
  timestamp: string;
  attemptNumber: number;
  maxAttempts: number;
  nextRetryAt: string | null;

  // Response details
  httpStatusCode?: number;
  smtpError?: string;
  errorMessage?: string;

  // Payload
  payload: string; // JSON stringified

  // Webhook specific
  webhookUrl?: string;
  hmacSignature?: string;
}

export interface DeliveryResult {
  success: boolean;
  status: DeliveryStatus;
  errorMessage?: string;
  httpStatusCode?: number;
  smtpError?: string;
}

export interface EmailPayload {
  to: string;
  subject: string;
  htmlBody: string;
  textBody: string;
}

export interface WebhookPayload {
  alertId: string;
  alertName: string;
  query: string;
  subreddits: string[];
  isAllSubreddits: boolean;
  timestamp: string;
  results: {
    posts: number;
    comments: number;
    totalMatches: number;
  };
  topPosts?: Array<{
    title: string;
    subreddit: string;
    author: string;
    score: number;
    url: string;
    createdAt: string;
  }>;
}

export interface InAppNotification {
  id: string;
  alertId: string;
  alertName: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  data?: {
    query: string;
    matchCount: number;
    subreddits: string[];
  };
}

export interface WebhookSecret {
  id: string;
  alertId: string;
  secret: string;
  createdAt: string;
  rotatedAt: string | null;
}

export interface RetryConfig {
  maxAttempts: number;
  baseDelayMs: number; // Base delay for exponential backoff
  maxDelayMs: number; // Maximum delay cap
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 5,
  baseDelayMs: 1000, // 1 second
  maxDelayMs: 300000, // 5 minutes
};

// Calculate next retry delay using exponential backoff
export function calculateRetryDelay(attemptNumber: number, config: RetryConfig = DEFAULT_RETRY_CONFIG): number {
  const exponentialDelay = config.baseDelayMs * Math.pow(2, attemptNumber - 1);
  return Math.min(exponentialDelay, config.maxDelayMs);
}

// Calculate next retry timestamp
export function calculateNextRetry(attemptNumber: number, config: RetryConfig = DEFAULT_RETRY_CONFIG): Date {
  const delayMs = calculateRetryDelay(attemptNumber, config);
  return new Date(Date.now() + delayMs);
}
