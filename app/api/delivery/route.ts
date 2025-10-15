import { NextRequest, NextResponse } from 'next/server';
import { deliveryLogStore, webhookSecretStore } from '@/lib/delivery-store';
import { alertStore } from '@/lib/alert-store';
import { testSend } from '@/lib/delivery-service';
import { generateWebhookSecret } from '@/lib/webhook-service';

// GET /api/delivery?alertId=xxx - Get delivery logs
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const alertId = searchParams.get('alertId');

    if (alertId) {
      const logs = await deliveryLogStore.getByAlertId(alertId);
      return NextResponse.json({
        logs,
        count: logs.length,
      });
    }

    const logs = await deliveryLogStore.getAll();
    return NextResponse.json({
      logs,
      count: logs.length,
    });
  } catch (error) {
    console.error('Get delivery logs error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch delivery logs' },
      { status: 500 }
    );
  }
}

// POST /api/delivery - Test send or rotate secret
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, alertId, channel } = body;

    if (action === 'test-send') {
      if (!alertId || !channel) {
        return NextResponse.json(
          { error: 'alertId and channel are required' },
          { status: 400 }
        );
      }

      const alert = await alertStore.getById(alertId);
      if (!alert) {
        return NextResponse.json(
          { error: 'Alert not found' },
          { status: 404 }
        );
      }

      // Verify the channel is configured
      if (!alert.deliveryConfig.channels.includes(channel)) {
        return NextResponse.json(
          { error: `Channel ${channel} is not configured for this alert` },
          { status: 400 }
        );
      }

      const result = await testSend(alert, channel as 'email' | 'in-app' | 'webhook');

      if (result.success) {
        return NextResponse.json({
          message: `Test ${channel} sent successfully`,
          result,
        });
      } else {
        return NextResponse.json(
          {
            error: `Test ${channel} failed`,
            result,
          },
          { status: 500 }
        );
      }
    }

    if (action === 'rotate-webhook-secret') {
      if (!alertId) {
        return NextResponse.json(
          { error: 'alertId is required' },
          { status: 400 }
        );
      }

      const alert = await alertStore.getById(alertId);
      if (!alert) {
        return NextResponse.json(
          { error: 'Alert not found' },
          { status: 404 }
        );
      }

      // Verify webhook channel is configured
      if (!alert.deliveryConfig.channels.includes('webhook')) {
        return NextResponse.json(
          { error: 'Webhook channel is not configured for this alert' },
          { status: 400 }
        );
      }

      const newSecret = generateWebhookSecret();
      const success = await webhookSecretStore.rotate(alertId, newSecret);

      if (!success) {
        // Secret doesn't exist yet, create it
        const { generateId } = await import('@/lib/alert-utils');
        await webhookSecretStore.set({
          id: generateId(),
          alertId,
          secret: newSecret,
          createdAt: new Date().toISOString(),
          rotatedAt: new Date().toISOString(),
        });
      }

      const secret = await webhookSecretStore.get(alertId);

      return NextResponse.json({
        message: 'Webhook secret rotated successfully',
        secret: secret?.secret,
        rotatedAt: secret?.rotatedAt || secret?.createdAt,
      });
    }

    if (action === 'get-webhook-secret') {
      if (!alertId) {
        return NextResponse.json(
          { error: 'alertId is required' },
          { status: 400 }
        );
      }

      const secret = await webhookSecretStore.get(alertId);
      if (!secret) {
        return NextResponse.json(
          { error: 'Webhook secret not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        secret: secret.secret,
        createdAt: secret.createdAt,
        rotatedAt: secret.rotatedAt,
      });
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Delivery action error:', error);
    return NextResponse.json(
      { error: 'Failed to perform action' },
      { status: 500 }
    );
  }
}
