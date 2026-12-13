-- CreateTable
CREATE TABLE "GskAssignment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "role" TEXT NOT NULL,
    "fromMonth" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "shopId" TEXT NOT NULL,
    CONSTRAINT "GskAssignment_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GskSetting" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "prepaidUntil" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "GskAssignment_shopId_fromMonth_key" ON "GskAssignment"("shopId", "fromMonth");

