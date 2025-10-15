import { NextRequest, NextResponse } from 'next/server';
import { Alert, UpdateAlertInput } from '@/lib/alert-types';
import { validateAlertInput, calculateNextRun } from '@/lib/alert-utils';
import { alertStore } from '@/lib/alert-store';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const alert = await alertStore.getById(id);

    if (!alert) {
      return NextResponse.json(
        { error: 'Alert not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ alert });
  } catch (error) {
    console.error('Get alert error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch alert' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body: UpdateAlertInput = await request.json();
    const existingAlert = await alertStore.getById(id);

    if (!existingAlert) {
      return NextResponse.json(
        { error: 'Alert not found' },
        { status: 404 }
      );
    }

    // Validate input if provided
    const fieldsToValidate: any = {};
    if (body.name !== undefined) fieldsToValidate.name = body.name;
    if (body.query !== undefined) fieldsToValidate.query = body.query;
    if (body.frequency !== undefined) fieldsToValidate.frequency = body.frequency;
    if (body.deliveryConfig !== undefined) fieldsToValidate.deliveryConfig = body.deliveryConfig;

    if (Object.keys(fieldsToValidate).length > 0) {
      // Add existing required fields for validation
      if (!fieldsToValidate.name) fieldsToValidate.name = existingAlert.name;
      if (!fieldsToValidate.query) fieldsToValidate.query = existingAlert.query;
      if (!fieldsToValidate.frequency) fieldsToValidate.frequency = existingAlert.frequency;
      if (!fieldsToValidate.deliveryConfig) fieldsToValidate.deliveryConfig = existingAlert.deliveryConfig;

      const validationErrors = validateAlertInput(fieldsToValidate);
      if (validationErrors.length > 0) {
        return NextResponse.json(
          {
            error: 'Validation failed',
            validationErrors,
          },
          { status: 400 }
        );
      }
    }

    // Check for duplicate name if name is being changed
    if (body.name && body.name !== existingAlert.name) {
      const alerts = await alertStore.getAll();
      const duplicateName = alerts.find(
        a => a.id !== id && a.name.toLowerCase() === body.name!.trim().toLowerCase()
      );
      if (duplicateName) {
        return NextResponse.json(
          {
            error: 'An alert with this name already exists',
            validationErrors: [{ field: 'name', message: 'Alert name must be unique' }],
          },
          { status: 409 }
        );
      }
    }

    // Update alert
    const updatedAlert: Alert = {
      ...existingAlert,
      ...(body.name && { name: body.name.trim() }),
      ...(body.query && { query: body.query.trim() }),
      ...(body.subreddits !== undefined && { subreddits: body.subreddits }),
      ...(body.isAllSubreddits !== undefined && { isAllSubreddits: body.isAllSubreddits }),
      ...(body.timeRange && { timeRange: body.timeRange }),
      ...(body.frequency && { frequency: body.frequency }),
      ...(body.deliveryConfig && { deliveryConfig: body.deliveryConfig }),
      ...(body.status && { status: body.status }),
      updatedAt: new Date().toISOString(),
    };

    // Recalculate next run if frequency changed or status changed to active
    if (body.frequency || (body.status === 'active' && existingAlert.status === 'paused')) {
      updatedAlert.nextRunAt = calculateNextRun(updatedAlert.frequency).toISOString();
    }

    // Clear next run if paused
    if (body.status === 'paused') {
      updatedAlert.nextRunAt = null;
    }

    await alertStore.update(id, updatedAlert);

    return NextResponse.json({
      alert: updatedAlert,
      message: 'Alert updated successfully',
    });
  } catch (error) {
    console.error('Update alert error:', error);
    return NextResponse.json(
      { error: 'Failed to update alert' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const success = await alertStore.delete(id);

    if (!success) {
      return NextResponse.json(
        { error: 'Alert not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'Alert deleted successfully',
    });
  } catch (error) {
    console.error('Delete alert error:', error);
    return NextResponse.json(
      { error: 'Failed to delete alert' },
      { status: 500 }
    );
  }
}
