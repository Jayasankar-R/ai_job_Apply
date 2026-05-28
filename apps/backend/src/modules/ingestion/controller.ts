import { JobSource } from "@prisma/client";
import { Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../../core/errors/app-error.js";
import { enqueueAllSourceSyncs, enqueueSourceSync } from "../../infra/queue/index.js";
import { prisma } from "../../core/db/prisma.js";

const sourceParamSchema = z.object({
  source: z.nativeEnum(JobSource)
});

export class IngestionController {
  triggerAll = async (_req: Request, res: Response) => {
    await enqueueAllSourceSyncs();
    res.status(202).json({ message: "Enqueued sync jobs for all sources" });
  };

  triggerBySource = async (req: Request, res: Response) => {
    const { source } = sourceParamSchema.parse(req.params);
    if (source === JobSource.MANUAL) {
      throw new AppError("MANUAL source does not support scraping", 400, "SOURCE_NOT_SCRAPABLE");
    }
    await enqueueSourceSync(source);
    res.status(202).json({ message: `Enqueued sync job for ${source}` });
  };

  health = async (_req: Request, res: Response) => {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const recent = await prisma.scraperLog.findMany({
      where: { startedAt: { gte: since } },
      orderBy: { startedAt: "desc" },
      take: 200
    });

    const byPlatform: Record<string, { success: number; failed: number; captcha: number; lastRunAt?: string }> = {};
    for (const row of recent) {
      const key = row.platform;
      byPlatform[key] ??= { success: 0, failed: 0, captcha: 0, lastRunAt: undefined };
      if (!byPlatform[key]!.lastRunAt) byPlatform[key]!.lastRunAt = row.startedAt.toISOString();
      if (row.status === "SUCCESS") byPlatform[key]!.success += 1;
      else if (row.status === "CAPTCHA_DETECTED") byPlatform[key]!.captcha += 1;
      else byPlatform[key]!.failed += 1;
    }

    res.json({
      windowHours: 24,
      since: since.toISOString(),
      byPlatform,
      recent: recent.slice(0, 25)
    });
  };
}
