import { PrismaClient } from "@prisma/client";
import { config } from "dotenv";

config();

const prisma = new PrismaClient();

async function main() {
  const userId = process.env.DEFAULT_USER_ID ?? "local-user";
  const userEmail = process.env.DEFAULT_USER_EMAIL ?? "local.user@aijobfind.dev";
  const userName = process.env.DEFAULT_USER_NAME ?? "Local User";

  await prisma.user.upsert({
    where: { id: userId },
    update: {
      email: userEmail,
      fullName: userName
    },
    create: {
      id: userId,
      email: userEmail,
      fullName: userName,
      passwordHash: null
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error("Failed to seed default local user", error);
    await prisma.$disconnect();
    process.exit(1);
  });
