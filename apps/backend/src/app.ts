import cors from "cors";
import express, { Express } from "express";
import helmet from "helmet";
import { apiRouter } from "./modules/index.js";
import { errorHandler, notFoundHandler } from "./core/middleware/error-handler.js";
import { requestLogger } from "./core/middleware/request-logger.js";

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  app.use(requestLogger);

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      timestamp: new Date().toISOString()
    });
  });

  app.use("/api/v1", apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
