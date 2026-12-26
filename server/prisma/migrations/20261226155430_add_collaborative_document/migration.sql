-- CreateTable
CREATE TABLE "CollaborativeDocument" (
    "id" TEXT NOT NULL,
    "fileId" TEXT NOT NULL,
    "state" BYTEA NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CollaborativeDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CollaborativeDocument_fileId_key" ON "CollaborativeDocument"("fileId");

-- AddForeignKey
ALTER TABLE "CollaborativeDocument" ADD CONSTRAINT "CollaborativeDocument_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "File"("id") ON DELETE CASCADE ON UPDATE CASCADE;
