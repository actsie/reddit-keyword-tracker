import { Alert } from './alert-types';
import {
  DeliveryLog,
  DeliveryResult,
  InAppNotification,
  DEFAULT_RETRY_CONFIG,
  calculateNextRetry,
} from './delivery-types';
import { deliveryLogStore, notificationStore, webhookSecretStore } from './delivery-store';
import { generateAlertEmail, sendEmail } from './email-service';
import { sendWebhook, generateWebhookSecret, createTestWebhookPayload } from './webhook-service';
import { generateId } from './alert-utils';

// Main delivery orchestration function
export async function deliverAlert(alert: Alert): Promise<void> {
  console.log(`[DELIVERY] Starting delivery for alert: ${alert.name} (${alert.id})`);

  const channels = alert.deliveryConfig.channels;

  // Create delivery logs for each channel
  for (const channel of channels) {
    const deliveryLog: DeliveryLog = {
      id: generateId(),
      alertId: alert.id,
      channel,
      status: 'pending',
      timestamp: new Date().toISOString(),
      attemptNumber: 1,
      maxAttempts: DEFAULT_RETRY_CONFIG.maxAttempts,
      nextRetryAt: new Date().toISOString(),
      payload: JSON.stringify({
        alertName: alert.name,
        query: alert.query,
        subreddits: alert.subreddits,
        isAllSubreddits: alert.isAllSubreddits,
      }),
    };

    await deliveryLogStore.create(deliveryLog);

    // Execute delivery
    await executeDelivery(alert, channel, deliveryLog.id);
  }
}

// Execute delivery for a specific channel
export async function executeDelivery(
  alert: Alert,
  channel: 'email' | 'in-app' | 'webhook',
  deliveryLogId: string
): Promise<void> {
  const log = await deliveryLogStore.getById(deliveryLogId);
  if (!log) {
    console.error(`[DELIVERY] Log not found: ${deliveryLogId}`);
    return;
  }

  console.log(`[DELIVERY] Executing ${channel} delivery (attempt ${log.attemptNumber}/${log.maxAttempts})`);

  let result: DeliveryResult;

  try {
    switch (channel) {
      case 'email':
        result = await deliverEmail(alert);
        break;
      case 'in-app':
        result = await deliverInApp(alert);
        break;
      case 'webhook':
        result = await deliverWebhook(alert);
        break;
      default:
        result = {
          success: false,
          status: 'failed',
          errorMessage: `Unknown channel: ${channel}`,
        };
    }
  } catch (error) {
    result = {
      success: false,
      status: 'failed',
      errorMessage: error instanceof Error ? error.message : 'Unknown error',
    };
  }

  // Update delivery log
  const updates: Partial<DeliveryLog> = {
    status: result.status,
    httpStatusCode: result.httpStatusCode,
    smtpError: result.smtpError,
    errorMessage: result.errorMessage,
  };

  // Handle retries for transient failures
  if (!result.success && result.status === 'retrying' && log.attemptNumber < log.maxAttempts) {
    const nextRetryDate = calculateNextRetry(log.attemptNumber, DEFAULT_RETRY_CONFIG);
    updates.nextRetryAt = nextRetryDate.toISOString();
    updates.status = 'retrying';

    console.log(
      `[DELIVERY] Scheduling retry ${log.attemptNumber + 1}/${log.maxAttempts} at ${nextRetryDate.toISOString()}`
    );
  } else if (!result.success) {
    // Max retries reached or permanent failure
    updates.status = 'failed';
    updates.nextRetryAt = null;
    console.log(`[DELIVERY] Delivery failed permanently after ${log.attemptNumber} attempts`);
  } else {
    updates.nextRetryAt = null;
    console.log(`[DELIVERY] Delivery succeeded on attempt ${log.attemptNumber}`);
  }

  await deliveryLogStore.update(deliveryLogId, updates);
}

// Email delivery implementation
async function deliverEmail(alert: Alert): Promise<DeliveryResult> {
  if (!alert.deliveryConfig.email) {
    return {
      success: false,
      status: 'failed',
      errorMessage: 'Email address not configured',
    };
  }

  // Generate email content
  const emailPayload = generateAlertEmail(
    alert.name,
    alert.query,
    15, // Mock match count
    alert.subreddits,
    [
      {
        title: 'Example Reddit Post',
        url: 'https://reddit.com/r/test',
        score: 100,
        subreddit: alert.subreddits[0] || 'all',
      },
    ]
  );

  emailPayload.to = alert.deliveryConfig.email;

  return await sendEmail(emailPayload);
}

// In-app notification delivery implementation
async function deliverInApp(alert: Alert): Promise<DeliveryResult> {
  const notification: InAppNotification = {
    id: generateId(),
    alertId: alert.id,
    alertName: alert.name,
    message: `Your alert "${alert.name}" has 15 new matches for "${alert.query}"`,
    timestamp: new Date().toISOString(),
    isRead: false,
    data: {
      query: alert.query,
      matchCount: 15,
      subreddits: alert.subreddits,
    },
  };

  await notificationStore.create(notification);

  return {
    success: true,
    status: 'sent',
  };
}

// Webhook delivery implementation
async function deliverWebhook(alert: Alert): Promise<DeliveryResult> {
  if (!alert.deliveryConfig.webhookUrl) {
    return {
      success: false,
      status: 'failed',
      errorMessage: 'Webhook URL not configured',
    };
  }

  // Get or create webhook secret
  let secret = await webhookSecretStore.get(alert.id);
  if (!secret) {
    secret = {
      id: generateId(),
      alertId: alert.id,
      secret: generateWebhookSecret(),
      createdAt: new Date().toISOString(),
      rotatedAt: null,
    };
    await webhookSecretStore.set(secret);
  }

  // Create webhook payload
  const payload = {
    alertId: alert.id,
    alertName: alert.name,
    query: alert.query,
    subreddits: alert.subreddits,
    isAllSubreddits: alert.isAllSubreddits,
    timestamp: new Date().toISOString(),
    results: {
      posts: 10,
      comments: 5,
      totalMatches: 15,
    },
    topPosts: [
      {
        title: 'Example Reddit Post',
        subreddit: alert.subreddits[0] || 'all',
        author: 'example_user',
        score: 100,
        url: 'https://reddit.com/r/test/comments/example',
        createdAt: new Date().toISOString(),
      },
    ],
  };

  return await sendWebhook(alert.deliveryConfig.webhookUrl, payload, secret.secret);
}

// Process pending retries
export async function processRetries(): Promise<void> {
  const pendingLogs = await deliveryLogStore.getPending();

  console.log(`[DELIVERY] Processing ${pendingLogs.length} pending retries`);

  for (const log of pendingLogs) {
    // Update attempt number
    await deliveryLogStore.update(log.id, {
      attemptNumber: log.attemptNumber + 1,
    });

    // Get the alert (in production, fetch from database)
    // For now, we'll skip if alert not found
    // In a real implementation, you'd fetch the alert and execute delivery
    console.log(`[DELIVERY] Would retry delivery for log ${log.id}, channel ${log.channel}`);
  }
}

// Test send functionality
export async function testSend(
  alert: Alert,
  channel: 'email' | 'in-app' | 'webhook'
): Promise<DeliveryResult> {
  console.log(`[DELIVERY] Test send for alert ${alert.name}, channel: ${channel}`);

  switch (channel) {
    case 'email':
      if (!alert.deliveryConfig.email) {
        return {
          success: false,
          status: 'failed',
          errorMessage: 'Email address not configured',
        };
      }
      const emailPayload = generateAlertEmail(alert.name, 'test query', 5, ['test'], []);
      emailPayload.to = alert.deliveryConfig.email;
      emailPayload.subject = `[TEST] ${emailPayload.subject}`;
      return await sendEmail(emailPayload);

    case 'in-app':
      const notification: InAppNotification = {
        id: generateId(),
        alertId: alert.id,
        alertName: alert.name,
        message: `[TEST] Test notification for "${alert.name}"`,
        timestamp: new Date().toISOString(),
        isRead: false,
        data: {
          query: 'test',
          matchCount: 0,
          subreddits: [],
        },
      };
      await notificationStore.create(notification);
      return {
        success: true,
        status: 'sent',
      };

    case 'webhook':
      if (!alert.deliveryConfig.webhookUrl) {
        return {
          success: false,
          status: 'failed',
          errorMessage: 'Webhook URL not configured',
        };
      }
      let secret = await webhookSecretStore.get(alert.id);
      if (!secret) {
        secret = {
          id: generateId(),
          alertId: alert.id,
          secret: generateWebhookSecret(),
          createdAt: new Date().toISOString(),
          rotatedAt: null,
        };
        await webhookSecretStore.set(secret);
      }
      const testPayload = createTestWebhookPayload(alert.id, alert.name);
      return await sendWebhook(alert.deliveryConfig.webhookUrl, testPayload, secret.secret);

    default:
      return {
        success: false,
        status: 'failed',
        errorMessage: `Unknown channel: ${channel}`,
      };
  }
}
