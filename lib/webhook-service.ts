import crypto from 'crypto';
import { WebhookPayload, DeliveryResult } from './delivery-types';

// Generate HMAC-SHA256 signature
export function generateHMACSignature(secret: string, payload: string): string {
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(payload);
  return hmac.digest('hex');
}

// Verify HMAC signature
export function verifyHMACSignature(secret: string, payload: string, signature: string): boolean {
  const expectedSignature = generateHMACSignature(secret, payload);
  // Use timing-safe comparison to prevent timing attacks
  try {
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  } catch {
    return false;
  }
}

// Generate a random webhook secret
export function generateWebhookSecret(): string {
  return crypto.randomBytes(32).toString('hex');
}

// Send webhook with HMAC signature
export async function sendWebhook(
  url: string,
  payload: WebhookPayload,
  secret: string
): Promise<DeliveryResult> {
  const payloadString = JSON.stringify(payload);
  const signature = generateHMACSignature(secret, payloadString);

  console.log('[WEBHOOK SERVICE] Sending webhook:', {
    url,
    payloadSize: payloadString.length,
    signature: `sha256=${signature.substring(0, 16)}...`,
  });

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-RKT-Signature': `sha256=${signature}`,
        'User-Agent': 'Reddit-Keyword-Tracker/1.0',
      },
      body: payloadString,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const statusCode = response.status;

    // Consider 2xx status codes as success
    if (response.ok) {
      return {
        success: true,
        status: 'sent',
        httpStatusCode: statusCode,
      };
    }

    // 4xx client errors (except 429) are permanent failures - don't retry
    if (statusCode >= 400 && statusCode < 500 && statusCode !== 429) {
      return {
        success: false,
        status: 'failed',
        httpStatusCode: statusCode,
        errorMessage: `Webhook endpoint returned ${statusCode} - permanent failure`,
      };
    }

    // 5xx server errors and 429 are transient - should retry
    return {
      success: false,
      status: 'retrying',
      httpStatusCode: statusCode,
      errorMessage: `Webhook endpoint returned ${statusCode} - will retry`,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    // Check if it's a timeout or network error (should retry)
    if (errorMessage.includes('aborted') || errorMessage.includes('timeout')) {
      return {
        success: false,
        status: 'retrying',
        errorMessage: 'Request timeout - will retry',
      };
    }

    if (errorMessage.includes('fetch failed') || errorMessage.includes('ECONNREFUSED')) {
      return {
        success: false,
        status: 'retrying',
        errorMessage: 'Network error - will retry',
      };
    }

    // Other errors are permanent
    return {
      success: false,
      status: 'failed',
      errorMessage: `Webhook delivery failed: ${errorMessage}`,
    };
  }
}

// Validate webhook URL
export function isValidWebhookUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// Create a test webhook payload
export function createTestWebhookPayload(alertId: string, alertName: string): WebhookPayload {
  return {
    alertId,
    alertName,
    query: 'test query',
    subreddits: ['technology'],
    isAllSubreddits: false,
    timestamp: new Date().toISOString(),
    results: {
      posts: 5,
      comments: 12,
      totalMatches: 17,
    },
    topPosts: [
      {
        title: 'Test Post: New AI Development',
        subreddit: 'technology',
        author: 'test_user',
        score: 1250,
        url: 'https://reddit.com/r/technology/comments/test123',
        createdAt: new Date().toISOString(),
      },
    ],
  };
}
