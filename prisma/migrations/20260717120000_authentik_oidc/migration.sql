ALTER TABLE "User" ALTER COLUMN "passwordHash" DROP NOT NULL;

ALTER TABLE "User" ADD COLUMN "authentikId" TEXT;

CREATE UNIQUE INDEX "User_authentikId_key" ON "User"("authentikId");
