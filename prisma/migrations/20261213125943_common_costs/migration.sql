-- AlterTable
ALTER TABLE "FixedCostItem" ADD COLUMN "discountAmount" REAL;
ALTER TABLE "FixedCostItem" ADD COLUMN "discountUntil" TEXT;
ALTER TABLE "FixedCostItem" ADD COLUMN "endDate" TEXT;
ALTER TABLE "FixedCostItem" ADD COLUMN "startDate" TEXT;

-- CreateTable
CREATE TABLE "CommonCost" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "startDate" TEXT NOT NULL,
    "endDate" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "CommonCostOverride" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "month" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "costId" TEXT NOT NULL,
    CONSTRAINT "CommonCostOverride_costId_fkey" FOREIGN KEY ("costId") REFERENCES "CommonCost" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "CommonCostOverride_costId_month_key" ON "CommonCostOverride"("costId", "month");

-- Starting common costs (editable in the app)
INSERT INTO "CommonCost" ("id", "name", "amount", "quantity", "startDate", "createdAt") VALUES
  ('common_gpt_plus', 'ChatGPT Plus', 20, 2, '2026-12-01', '2026-12-01T00:00:00.000+00:00'),
  ('common_claude_pro', 'Claude Pro', 20, 1, '2026-12-01', '2026-12-01T00:00:00.000+00:00'),
  ('common_railway', 'Railway 서버', 30, 1, '2026-12-01', '2026-12-01T00:00:00.000+00:00');
