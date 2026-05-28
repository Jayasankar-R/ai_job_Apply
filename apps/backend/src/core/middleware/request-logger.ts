import { NextFunction, Request, Response } from "express";
import { logger } from "../logger/logger.js";

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    const payload = {
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2))
    };

    if (res.statusCode >= 500) {
      logger.error(payload, "Request completed");
      return;
    }

    if (res.statusCode >= 400) {
      logger.warn(payload, "Request completed");
      return;
    }

    logger.info(payload, "Request completed");
  });

  next();
}
