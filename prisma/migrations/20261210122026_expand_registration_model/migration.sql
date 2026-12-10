/*
  Warnings:

  - Added the required column `formData` to the `registrations` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "registrations" ADD COLUMN     "formData" JSONB NOT NULL,
ADD COLUMN     "participantPhone" TEXT,
ALTER COLUMN "participantName" DROP NOT NULL,
ALTER COLUMN "participantEmail" DROP NOT NULL;
