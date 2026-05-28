import cron from "node-cron";
import { env } from "../../core/config/env.js";
import { logger } from "../../core/logger/logger.js";
import { enqueueAllSourceSyncs, startApplyWorker, startIngestionWorker, startEmailWorker } from "../queue/index.js";
import { enqueueSourceSync } from "../queue/ingestion-queue.js";
import { JobSource } from "@prisma/client";

let schedulersRegistered = false;

export function registerSchedulers(): void {
  if (schedulersRegistered) return;

  startIngestionWorker();
  startEmailWorker();
  startApplyWorker();

  const perSourceCrons: Array<{ source: JobSource; cronExpr: string }> = [
    { source: JobSource.LINKEDIN, cronExpr: env.SCRAPE_CRON_LINKEDIN },
    { source: JobSource.NAUKRI, cronExpr: env.SCRAPE_CRON_NAUKRI },
    { source: JobSource.INSTAHYRE, cronExpr: env.SCRAPE_CRON_INSTAHYRE }
  ].filter((x) => Boolean(x.cronExpr));

  if (perSourceCrons.length > 0) {
    for (const { source, cronExpr } of perSourceCrons) {
      cron.schedule(cronExpr, async () => {
        try {
          await enqueueSourceSync(source);
          logger.info({ cron: cronExpr, source }, "Enqueued periodic job source sync");
        } catch (error) {
          logger.error({ error, source }, "Failed to enqueue periodic job sync");
        }
      });
    }
  } else {
    cron.schedule(env.SCRAPE_CRON, async () => {
      try {
        await enqueueAllSourceSyncs();
        logger.info({ cron: env.SCRAPE_CRON }, "Enqueued periodic job source sync");
      } catch (error) {
        logger.error({ error }, "Failed to enqueue periodic job sync");
      }
    });
  }

  schedulersRegistered = true;
}
