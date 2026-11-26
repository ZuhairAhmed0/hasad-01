-- CreateEnum
CREATE TYPE "FarmingSystem" AS ENUM ('RAINFED', 'IRRIGATED');

-- CreateEnum
CREATE TYPE "PriceTrend" AS ENUM ('UP', 'STABLE', 'DOWN');

-- CreateEnum
CREATE TYPE "QualityGrade" AS ENUM ('A', 'B', 'C');

-- CreateEnum
CREATE TYPE "ListingStatus" AS ENUM ('AVAILABLE', 'SOLD');

-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateTable
CREATE TABLE "states" (
    "code" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "farming_system" "FarmingSystem" NOT NULL,
    "description_ar" TEXT NOT NULL,

    CONSTRAINT "states_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "market_prices" (
    "id" TEXT NOT NULL,
    "state_code" TEXT NOT NULL,
    "market_name" TEXT NOT NULL,
    "crop_name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "min_price" INTEGER NOT NULL,
    "max_price" INTEGER NOT NULL,
    "avg_price" INTEGER NOT NULL,
    "trend" "PriceTrend" NOT NULL DEFAULT 'STABLE',
    "is_demo_data" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "market_prices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crop_listings" (
    "id" TEXT NOT NULL,
    "state_code" TEXT NOT NULL,
    "locality" TEXT NOT NULL,
    "farmer_name" TEXT NOT NULL,
    "farmer_phone" TEXT NOT NULL,
    "crop_name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit" TEXT NOT NULL,
    "asking_price" INTEGER NOT NULL,
    "quality_grade" "QualityGrade" NOT NULL DEFAULT 'A',
    "is_perishable_urgent" BOOLEAN NOT NULL DEFAULT false,
    "harvest_date" TEXT NOT NULL,
    "status" "ListingStatus" NOT NULL DEFAULT 'AVAILABLE',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crop_listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offers" (
    "id" TEXT NOT NULL,
    "listing_id" TEXT NOT NULL,
    "buyer_name" TEXT NOT NULL,
    "buyer_phone" TEXT NOT NULL,
    "offered_price" INTEGER NOT NULL,
    "requested_qty" INTEGER NOT NULL,
    "includes_transport" BOOLEAN NOT NULL DEFAULT false,
    "status" "OfferStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seasonal_guides" (
    "id" TEXT NOT NULL,
    "state_code" TEXT NOT NULL,
    "crop_name" TEXT NOT NULL,
    "season_type" TEXT NOT NULL,
    "planting_window" TEXT NOT NULL,
    "harvest_window" TEXT NOT NULL,
    "irrigation_schedule" TEXT NOT NULL,
    "nutrition_tips" TEXT NOT NULL,
    "common_pests" TEXT NOT NULL,
    "prevention_steps" TEXT NOT NULL,

    CONSTRAINT "seasonal_guides_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "market_prices_state_code_crop_name_key" ON "market_prices"("state_code", "crop_name");

-- CreateIndex
CREATE INDEX "crop_listings_state_code_status_idx" ON "crop_listings"("state_code", "status");

-- CreateIndex
CREATE INDEX "offers_listing_id_idx" ON "offers"("listing_id");

-- CreateIndex
CREATE UNIQUE INDEX "seasonal_guides_state_code_crop_name_key" ON "seasonal_guides"("state_code", "crop_name");

-- AddForeignKey
ALTER TABLE "market_prices" ADD CONSTRAINT "market_prices_state_code_fkey" FOREIGN KEY ("state_code") REFERENCES "states"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crop_listings" ADD CONSTRAINT "crop_listings_state_code_fkey" FOREIGN KEY ("state_code") REFERENCES "states"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "crop_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seasonal_guides" ADD CONSTRAINT "seasonal_guides_state_code_fkey" FOREIGN KEY ("state_code") REFERENCES "states"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
