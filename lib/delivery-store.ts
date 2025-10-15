import { DeliveryLog, InAppNotification, WebhookSecret } from './delivery-types';
import { prisma } from './prisma';

// Database-backed delivery stores using Prisma
export const deliveryLogStore = {
  async getAll(): Promise<DeliveryLog[]> {
    const logs = await prisma.deliveryLog.findMany({
      orderBy: { timestamp: 'desc' },
    });
    return logs.map(dbLogToLog);
  },

  async getByAlertId(alertId: string): Promise<DeliveryLog[]> {
    const logs = await prisma.deliveryLog.findMany({
      where: { alertId },
      orderBy: { timestamp: 'desc' },
    });
    return logs.map(dbLogToLog);
  },

  async getById(id: string): Promise<DeliveryLog | null> {
    const log = await prisma.deliveryLog.findUnique({
      where: { id },
    });
    return log ? dbLogToLog(log) : null;
  },

  async getPending(): Promise<DeliveryLog[]> {
    const now = new Date();
    const logs = await prisma.deliveryLog.findMany({
      where: {
        status: { in: ['pending', 'retrying'] },
        nextRetryAt: { lte: now },
      },
    });
    return logs.map(dbLogToLog);
  },

  async create(log: DeliveryLog): Promise<void> {
    await prisma.deliveryLog.create({
      data: logToDbLog(log),
    });
  },

  async update(id: string, updates: Partial<DeliveryLog>): Promise<boolean> {
    try {
      const existing = await prisma.deliveryLog.findUnique({ where: { id } });
      if (!existing) return false;

      const merged = { ...dbLogToLog(existing), ...updates };
      await prisma.deliveryLog.update({
        where: { id },
        data: logToDbLog(merged),
      });
      return true;
    } catch (error) {
      return false;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      await prisma.deliveryLog.delete({ where: { id } });
      return true;
    } catch (error) {
      return false;
    }
  },

  async clear(): Promise<void> {
    await prisma.deliveryLog.deleteMany({});
  },
};

function logToDbLog(log: DeliveryLog) {
  return {
    id: log.id,
    alertId: log.alertId,
    channel: log.channel,
    status: log.status,
    timestamp: new Date(log.timestamp),
    attemptNumber: log.attemptNumber,
    maxAttempts: log.maxAttempts,
    nextRetryAt: log.nextRetryAt ? new Date(log.nextRetryAt) : null,
    httpStatusCode: log.httpStatusCode || null,
    smtpError: log.smtpError || null,
    errorMessage: log.errorMessage || null,
    payload: log.payload,
    webhookUrl: log.webhookUrl || null,
    hmacSignature: log.hmacSignature || null,
  };
}

function dbLogToLog(dbLog: any): DeliveryLog {
  return {
    id: dbLog.id,
    alertId: dbLog.alertId,
    channel: dbLog.channel,
    status: dbLog.status,
    timestamp: dbLog.timestamp.toISOString(),
    attemptNumber: dbLog.attemptNumber,
    maxAttempts: dbLog.maxAttempts,
    nextRetryAt: dbLog.nextRetryAt?.toISOString() || null,
    httpStatusCode: dbLog.httpStatusCode || undefined,
    smtpError: dbLog.smtpError || undefined,
    errorMessage: dbLog.errorMessage || undefined,
    payload: dbLog.payload,
    webhookUrl: dbLog.webhookUrl || undefined,
    hmacSignature: dbLog.hmacSignature || undefined,
  };
}

export const notificationStore = {
  async getAll(): Promise<InAppNotification[]> {
    const notifications = await prisma.notification.findMany({
      orderBy: { timestamp: 'desc' },
      take: 100, // Keep only last 100
    });
    return notifications.map(dbNotificationToNotification);
  },

  async getUnread(): Promise<InAppNotification[]> {
    const notifications = await prisma.notification.findMany({
      where: { isRead: false },
      orderBy: { timestamp: 'desc' },
    });
    return notifications.map(dbNotificationToNotification);
  },

  async getUnreadCount(): Promise<number> {
    return await prisma.notification.count({
      where: { isRead: false },
    });
  },

  async getById(id: string): Promise<InAppNotification | null> {
    const notification = await prisma.notification.findUnique({
      where: { id },
    });
    return notification ? dbNotificationToNotification(notification) : null;
  },

  async create(notification: InAppNotification): Promise<void> {
    await prisma.notification.create({
      data: notificationToDbNotification(notification),
    });

    // Keep only last 100 notifications
    const count = await prisma.notification.count();
    if (count > 100) {
      const toDelete = await prisma.notification.findMany({
        orderBy: { timestamp: 'asc' },
        take: count - 100,
        select: { id: true },
      });
      await prisma.notification.deleteMany({
        where: { id: { in: toDelete.map(n => n.id) } },
      });
    }
  },

  async markAsRead(id: string): Promise<boolean> {
    try {
      await prisma.notification.update({
        where: { id },
        data: { isRead: true },
      });
      return true;
    } catch (error) {
      return false;
    }
  },

  async markAllAsRead(): Promise<void> {
    await prisma.notification.updateMany({
      where: { isRead: false },
      data: { isRead: true },
    });
  },

  async delete(id: string): Promise<boolean> {
    try {
      await prisma.notification.delete({ where: { id } });
      return true;
    } catch (error) {
      return false;
    }
  },

  async clear(): Promise<void> {
    await prisma.notification.deleteMany({});
  },
};

function notificationToDbNotification(notification: InAppNotification) {
  return {
    id: notification.id,
    alertId: notification.alertId,
    alertName: notification.alertName,
    message: notification.message,
    timestamp: new Date(notification.timestamp),
    isRead: notification.isRead,
    dataJson: notification.data ? JSON.stringify(notification.data) : null,
  };
}

function dbNotificationToNotification(dbNotification: any): InAppNotification {
  return {
    id: dbNotification.id,
    alertId: dbNotification.alertId,
    alertName: dbNotification.alertName,
    message: dbNotification.message,
    timestamp: dbNotification.timestamp.toISOString(),
    isRead: dbNotification.isRead,
    data: dbNotification.dataJson ? JSON.parse(dbNotification.dataJson) : undefined,
  };
}

export const webhookSecretStore = {
  async get(alertId: string): Promise<WebhookSecret | null> {
    const secret = await prisma.webhookSecret.findUnique({
      where: { alertId },
    });
    return secret ? dbSecretToSecret(secret) : null;
  },

  async set(secret: WebhookSecret): Promise<void> {
    await prisma.webhookSecret.upsert({
      where: { alertId: secret.alertId },
      update: secretToDbSecret(secret),
      create: secretToDbSecret(secret),
    });
  },

  async rotate(alertId: string, newSecret: string): Promise<boolean> {
    try {
      await prisma.webhookSecret.update({
        where: { alertId },
        data: {
          secret: newSecret,
          rotatedAt: new Date(),
        },
      });
      return true;
    } catch (error) {
      return false;
    }
  },

  async delete(alertId: string): Promise<boolean> {
    try {
      await prisma.webhookSecret.delete({ where: { alertId } });
      return true;
    } catch (error) {
      return false;
    }
  },

  async clear(): Promise<void> {
    await prisma.webhookSecret.deleteMany({});
  },
};

function secretToDbSecret(secret: WebhookSecret) {
  return {
    id: secret.id,
    alertId: secret.alertId,
    secret: secret.secret,
    createdAt: new Date(secret.createdAt),
    rotatedAt: secret.rotatedAt ? new Date(secret.rotatedAt) : null,
  };
}

function dbSecretToSecret(dbSecret: any): WebhookSecret {
  return {
    id: dbSecret.id,
    alertId: dbSecret.alertId,
    secret: dbSecret.secret,
    createdAt: dbSecret.createdAt.toISOString(),
    rotatedAt: dbSecret.rotatedAt?.toISOString() || null,
  };
}
