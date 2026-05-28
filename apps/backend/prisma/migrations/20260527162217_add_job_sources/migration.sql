-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "JobSource" ADD VALUE 'LINKEDIN';
ALTER TYPE "JobSource" ADD VALUE 'NAUKRI';
ALTER TYPE "JobSource" ADD VALUE 'INSTAHYRE';
ALTER TYPE "JobSource" ADD VALUE 'Y_COMBINATOR';
