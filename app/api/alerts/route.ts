import { NextRequest, NextResponse } from 'next/server';
import { Alert, CreateAlertInput, AlertStatus } from '@/lib/alert-types';
import { validateAlertInput, calculateNextRun, generateId } from '@/lib/alert-utils';
import { alertStore } from '@/lib/alert-store';

export async function GET(request: NextRequest) {
  try {
    // Return all alerts
    const alerts = await alertStore.getAll();
    return NextResponse.json({
      alerts,
      count: alerts.length,
    });
  } catch (error) {
    console.error('Get alerts error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch alerts' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: CreateAlertInput = await request.json();

    // Validate input
    const validationErrors = validateAlertInput(body);
    if (validationErrors.length > 0) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          validationErrors,
        },
        { status: 400 }
      );
    }

    // Check for duplicate name
    const alerts = await alertStore.getAll();
    const existingAlert = alerts.find(
      a => a.name.toLowerCase() === body.name.trim().toLowerCase()
    );
    if (existingAlert) {
      return NextResponse.json(
        {
          error: 'An alert with this name already exists',
          validationErrors: [{ field: 'name', message: 'Alert name must be unique' }],
        },
        { status: 409 }
      );
    }

    // Create new alert
    const now = new Date().toISOString();
    const nextRunAt = calculateNextRun(body.frequency).toISOString();

    const newAlert: Alert = {
      id: generateId(),
      name: body.name.trim(),
      query: body.query.trim(),
      subreddits: body.subreddits,
      isAllSubreddits: body.isAllSubreddits,
      timeRange: body.timeRange,
      frequency: body.frequency,
      deliveryConfig: body.deliveryConfig,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      nextRunAt,
      lastDeliveredAt: null,
    };

    await alertStore.create(newAlert);

    return NextResponse.json(
      {
        alert: newAlert,
        message: 'Alert created successfully',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create alert error:', error);
    return NextResponse.json(
      { error: 'Failed to create alert' },
      { status: 500 }
    );
  }
}
