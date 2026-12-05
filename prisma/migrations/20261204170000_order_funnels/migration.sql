-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "funnelStageId" TEXT;

-- CreateTable
CREATE TABLE "OrderFunnel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrderFunnel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderFunnelStage" (
    "id" TEXT NOT NULL,
    "funnelId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "orderStatus" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "OrderFunnelStage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "OrderFunnelStage_funnelId_sortOrder_idx" ON "OrderFunnelStage"("funnelId", "sortOrder");

-- CreateIndex
CREATE INDEX "Order_funnelStageId_idx" ON "Order"("funnelStageId");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_funnelStageId_fkey" FOREIGN KEY ("funnelStageId") REFERENCES "OrderFunnelStage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderFunnelStage" ADD CONSTRAINT "OrderFunnelStage_funnelId_fkey" FOREIGN KEY ("funnelId") REFERENCES "OrderFunnel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
