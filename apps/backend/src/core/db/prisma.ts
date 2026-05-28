import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __aijobfindPrisma__: PrismaClient | undefined;
}

const prismaClient =
  globalThis.__aijobfindPrisma__ ??
  new PrismaClient({
    log: ["warn", "error"]
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__aijobfindPrisma__ = prismaClient;
}

export const prisma = prismaClient;

export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
