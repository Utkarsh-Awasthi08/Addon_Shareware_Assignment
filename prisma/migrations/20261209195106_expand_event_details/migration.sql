/*
  Warnings:

  - Added the required column `category` to the `events` table without a default value. This is not possible if the table is not empty.
  - Added the required column `contactEmail` to the `events` table without a default value. This is not possible if the table is not empty.
  - Added the required column `date` to the `events` table without a default value. This is not possible if the table is not empty.
  - Added the required column `description` to the `events` table without a default value. This is not possible if the table is not empty.
  - Added the required column `organizerName` to the `events` table without a default value. This is not possible if the table is not empty.
  - Made the column `venue` on table `events` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "events" ADD COLUMN     "bannerUrl" TEXT,
ADD COLUMN     "category" TEXT NOT NULL,
ADD COLUMN     "contactEmail" TEXT NOT NULL,
ADD COLUMN     "contactPhone" TEXT,
ADD COLUMN     "date" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "description" TEXT NOT NULL,
ADD COLUMN     "logoUrl" TEXT,
ADD COLUMN     "organizerName" TEXT NOT NULL,
ADD COLUMN     "promoVideoUrl" TEXT,
ALTER COLUMN "venue" SET NOT NULL;
