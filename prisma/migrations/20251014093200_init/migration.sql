-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "subreddits" TEXT NOT NULL,
    "isAllSubreddits" BOOLEAN NOT NULL,
    "timeRange" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "deliveryChannels" TEXT NOT NULL,
    "deliveryEmail" TEXT,
    "deliveryWebhookUrl" TEXT,
    "status" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "nextRunAt" DATETIME,
    "lastDeliveredAt" DATETIME,
    "lastRunStatus" TEXT,
    "lastRunError" TEXT
);

-- CreateTable
CREATE TABLE "DeliveryLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "alertId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attemptNumber" INTEGER NOT NULL DEFAULT 1,
    "maxAttempts" INTEGER NOT NULL DEFAULT 5,
    "nextRetryAt" DATETIME,
    "httpStatusCode" INTEGER,
    "smtpError" TEXT,
    "errorMessage" TEXT,
    "payload" TEXT NOT NULL,
    "webhookUrl" TEXT,
    "hmacSignature" TEXT,
    CONSTRAINT "DeliveryLog_alertId_fkey" FOREIGN KEY ("alertId") REFERENCES "Alert" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "alertId" TEXT NOT NULL,
    "alertName" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "dataJson" TEXT,
    CONSTRAINT "Notification_alertId_fkey" FOREIGN KEY ("alertId") REFERENCES "Alert" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WebhookSecret" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "alertId" TEXT NOT NULL,
    "secret" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rotatedAt" DATETIME,
    CONSTRAINT "WebhookSecret_alertId_fkey" FOREIGN KEY ("alertId") REFERENCES "Alert" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Alert_name_key" ON "Alert"("name");

-- CreateIndex
CREATE INDEX "Alert_status_nextRunAt_idx" ON "Alert"("status", "nextRunAt");

-- CreateIndex
CREATE INDEX "DeliveryLog_alertId_idx" ON "DeliveryLog"("alertId");

-- CreateIndex
CREATE INDEX "DeliveryLog_status_nextRetryAt_idx" ON "DeliveryLog"("status", "nextRetryAt");

-- CreateIndex
CREATE INDEX "Notification_alertId_idx" ON "Notification"("alertId");

-- CreateIndex
CREATE INDEX "Notification_isRead_timestamp_idx" ON "Notification"("isRead", "timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "WebhookSecret_alertId_key" ON "WebhookSecret"("alertId");
