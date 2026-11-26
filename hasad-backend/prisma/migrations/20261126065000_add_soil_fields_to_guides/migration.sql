-- AlterTable
ALTER TABLE "seasonal_guides"
ADD COLUMN "soil_type" TEXT NOT NULL DEFAULT '',
ADD COLUMN "soil_management_tips" TEXT NOT NULL DEFAULT '';
