import { Alert } from './alert-types';
import { prisma } from './prisma';

// Database-backed alert store using Prisma
export const alertStore = {
  async getAll(): Promise<Alert[]> {
    const alerts = await prisma.alert.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return alerts.map(dbAlertToAlert);
  },

  async getById(id: string): Promise<Alert | null> {
    const alert = await prisma.alert.findUnique({
      where: { id },
    });
    return alert ? dbAlertToAlert(alert) : null;
  },

  async create(alert: Alert): Promise<void> {
    await prisma.alert.create({
      data: alertToDbAlert(alert),
    });
  },

  async update(id: string, updatedAlert: Alert): Promise<boolean> {
    try {
      await prisma.alert.update({
        where: { id },
        data: alertToDbAlert(updatedAlert),
      });
      return true;
    } catch (error) {
      return false;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      await prisma.alert.delete({
        where: { id },
      });
      return true;
    } catch (error) {
      return false;
    }
  },

  // For testing/debugging
  async clear(): Promise<void> {
    await prisma.alert.deleteMany({});
  },
};

// Helper functions to convert between Alert type and Prisma model
function alertToDbAlert(alert: Alert) {
  return {
    id: alert.id,
    name: alert.name,
    query: alert.query,
    subreddits: JSON.stringify(alert.subreddits),
    isAllSubreddits: alert.isAllSubreddits,
    timeRange: JSON.stringify(alert.timeRange),
    frequency: alert.frequency,
    deliveryChannels: JSON.stringify(alert.deliveryConfig.channels),
    deliveryEmail: alert.deliveryConfig.email || null,
    deliveryWebhookUrl: alert.deliveryConfig.webhookUrl || null,
    status: alert.status,
    createdAt: new Date(alert.createdAt),
    updatedAt: new Date(alert.updatedAt),
    nextRunAt: alert.nextRunAt ? new Date(alert.nextRunAt) : null,
    lastDeliveredAt: alert.lastDeliveredAt ? new Date(alert.lastDeliveredAt) : null,
    lastRunStatus: alert.lastRunStatus || null,
    lastRunError: alert.lastRunError || null,
  };
}

function dbAlertToAlert(dbAlert: any): Alert {
  return {
    id: dbAlert.id,
    name: dbAlert.name,
    query: dbAlert.query,
    subreddits: JSON.parse(dbAlert.subreddits),
    isAllSubreddits: dbAlert.isAllSubreddits,
    timeRange: JSON.parse(dbAlert.timeRange),
    frequency: dbAlert.frequency,
    deliveryConfig: {
      channels: JSON.parse(dbAlert.deliveryChannels),
      email: dbAlert.deliveryEmail || undefined,
      webhookUrl: dbAlert.deliveryWebhookUrl || undefined,
    },
    status: dbAlert.status,
    createdAt: dbAlert.createdAt.toISOString(),
    updatedAt: dbAlert.updatedAt.toISOString(),
    nextRunAt: dbAlert.nextRunAt?.toISOString() || null,
    lastDeliveredAt: dbAlert.lastDeliveredAt?.toISOString() || null,
    lastRunStatus: dbAlert.lastRunStatus || undefined,
    lastRunError: dbAlert.lastRunError || undefined,
  };
}
