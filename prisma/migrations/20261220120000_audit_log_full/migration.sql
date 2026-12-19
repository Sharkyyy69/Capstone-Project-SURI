-- RedefineTable
-- Rebuild the audit table with the full field set: sequential log code,
-- acting user id/name/role, activity type, description, status, timestamp.
-- The interim table only ever held development rows, so it is recreated.
DROP TABLE IF EXISTS "AuditLog";

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "logCode" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userName" TEXT NOT NULL,
    "userRole" TEXT NOT NULL,
    "activityType" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Success',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "AuditLog_logCode_key" ON "AuditLog"("logCode");
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX "AuditLog_activityType_idx" ON "AuditLog"("activityType");
CREATE INDEX "AuditLog_userName_idx" ON "AuditLog"("userName");
