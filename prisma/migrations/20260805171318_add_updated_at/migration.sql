-- AlterTable
ALTER TABLE "ReputationLog" ADD COLUMN "catatan" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PriceEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "productId" TEXT NOT NULL,
    "storeId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "harga" INTEGER NOT NULL,
    "tanggalBeli" DATETIME NOT NULL,
    "fotoStrukUrl" TEXT NOT NULL,
    "imageHash" TEXT,
    "ocrExtractedData" JSONB,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PriceEntry_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PriceEntry_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "Store" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PriceEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_PriceEntry" ("createdAt", "fotoStrukUrl", "harga", "id", "imageHash", "ocrExtractedData", "productId", "status", "storeId", "tanggalBeli", "userId") SELECT "createdAt", "fotoStrukUrl", "harga", "id", "imageHash", "ocrExtractedData", "productId", "status", "storeId", "tanggalBeli", "userId" FROM "PriceEntry";
DROP TABLE "PriceEntry";
ALTER TABLE "new_PriceEntry" RENAME TO "PriceEntry";
CREATE INDEX "PriceEntry_productId_status_idx" ON "PriceEntry"("productId", "status");
CREATE INDEX "PriceEntry_imageHash_idx" ON "PriceEntry"("imageHash");
CREATE INDEX "PriceEntry_status_idx" ON "PriceEntry"("status");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
