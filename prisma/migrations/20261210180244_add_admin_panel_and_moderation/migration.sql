-- AlterTable
ALTER TABLE "events" ADD COLUMN     "isTakenDown" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "takedownReason" TEXT;

-- AlterTable
ALTER TABLE "organizations" ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "admins" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admins_email_key" ON "admins"("email");

-- CreateIndex
CREATE INDEX "events_isTakenDown_idx" ON "events"("isTakenDown");

-- CreateIndex
CREATE INDEX "organizations_isActive_idx" ON "organizations"("isActive");
