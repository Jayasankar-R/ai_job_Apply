import { JobSource } from "@prisma/client";
import { Queue, Worker } from "bullmq";
import { env } from "../../core/config/env.js";
import { logger } from "../../core/logger/logger.js";
import { JobsRepository } from "../../modules/jobs/repository.js";
import { IngestionService } from "../../modules/ingestion/service.js";
import { AppError } from "../../core/errors/app-error.js";
import { checkRateLimit } from "../../core/infra/rate-limit/redis-rate-limiter.js";


import { prisma } from "../../core/db/prisma.js";

const ingestionService = new IngestionService(new JobsRepository());
const queueName = "job-ingestion";

export const ingestionQueue = new Queue(queueName, {
  connection: {
    url: env.REDIS_URL
  },
  defaultJobOptions: {
    attempts: env.SCRAPE_MAX_RETRIES,
    backoff: {
      type: "exponential",
      delay: 5_000
    },
    removeOnComplete: true,
    removeOnFail: false
  }
});

let workerStarted = false;

export function startIngestionWorker(): void {
  if (workerStarted) return;

  const worker = new Worker(
    queueName,
    async (job) => {
      const source = job.data.source as JobSource;
      logger.info({ source, jobId: job.id }, "Starting ingestion queue job");

      // Global/per-platform conservative rate limiting at the queue layer as well.
      // (This protects even if scraping implementation changes later.)
      const global = await checkRateLimit({
        key: "ingestion:global",
        limit: env.SCRAPE_GLOBAL_MAX_PER_MIN,
        windowMs: 60_000
      });
      if (!global.ok) {
        const delay = global.resetInMs + Math.floor(Math.random() * 2_000);
        logger.warn({ source, delayMs: delay }, "Ingestion globally rate-limited; sleeping");
        await new Promise((r) => setTimeout(r, delay));
      }

      // Verify scraper session status before aggressive scraping attempt
      const session = await prisma.scraperSession.findUnique({
        where: { platform: source }
      });

      if (session && session.status === "CAPTCHA_PAUSED") {
        logger.warn({ source }, "Ingestion aborted: platform session is locked by active CAPTCHA");
        throw new AppError(
          `Scraping platform ${source} is currently paused because a CAPTCHA challenge was detected. Please resolve it by triggering a manual login.`,
          423,
          "SCRAPER_PAUSED_CAPTCHA"
        );
      }

      return ingestionService.scrapeAndStore(source);
    },
    {
      connection: {
        url: env.REDIS_URL
      },
      limiter: {
        max: env.SCRAPE_GLOBAL_MAX_PER_MIN,
        duration: 60_000
      },
      concurrency: env.SCRAPE_CONCURRENCY
    }
  );

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id, source: job.data.source }, "Ingestion job completed");
  });

  worker.on("failed", (job, error) => {
    logger.error({ jobId: job?.id, source: job?.data.source, error }, "Ingestion job failed");
  });

  workerStarted = true;
}

export async function enqueueSourceSync(source: JobSource) {
  return ingestionQueue.add(
    `sync-${source.toLowerCase()}`,
    { source },
    {
      // IMPORTANT: use a unique jobId so manual triggers always enqueue a fresh run.
      // Using a constant jobId makes BullMQ de-duplicate and ignore subsequent triggers.
      jobId: `sync-${source}-${Date.now()}`
    }
  );
}

export async function enqueueAllSourceSyncs() {
  const sources = ingestionService.getSyncSources();
  await Promise.all(sources.map((source) => enqueueSourceSync(source)));
}
