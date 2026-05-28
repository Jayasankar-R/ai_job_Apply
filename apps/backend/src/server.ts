import { createApp } from "./app.js";
import { env } from "./core/config/env.js";
import { connectDatabase, disconnectDatabase } from "./core/db/prisma.js";
import { logger } from "./core/logger/logger.js";
import { registerSchedulers } from "./infra/scheduler/index.js";

const app = createApp();

async function bootstrap() {
  await connectDatabase();

  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, "Backend server started");
    registerSchedulers();
  });

  async function shutdown(signal: NodeJS.Signals) {
    logger.info({ signal }, "Shutting down backend server");
    server.close(async () => {
      await disconnectDatabase();
      logger.info("Database disconnected");
      process.exit(0);
    });
  }

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

bootstrap().catch(async (error) => {
  logger.error({ error }, "Failed to bootstrap backend server");
  await disconnectDatabase();
  process.exit(1);
});
