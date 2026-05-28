import { Queue, Worker } from "bullmq";
import { env } from "../../core/config/env.js";
import { logger } from "../../core/logger/logger.js";
import { JobsRepository } from "../../modules/jobs/repository.js";
import { ApplicationsRepository } from "../../modules/applications/repository.js";
import { ResumesRepository } from "../../modules/resumes/repository.js";
import { MatchScoringService } from "../../modules/match-scoring/service.js";
import { ApplyService } from "../../modules/apply/service.js";
import { ApplyBatchService, type BatchRunInput } from "../../modules/apply/batch-service.js";

const queueName = "job-apply";

export const applyQueue = new Queue(queueName, {
  connection: { url: env.REDIS_URL },
  defaultJobOptions: {
    attempts: 1,
    removeOnComplete: true,
    removeOnFail: false
  }
});

let workerStarted = false;

export function startApplyWorker(): void {
  if (workerStarted) return;

  const jobsRepository = new JobsRepository();
  const applicationsRepository = new ApplicationsRepository();
  const resumesRepository = new ResumesRepository();
  const matchScoringService = new MatchScoringService();
  const applyService = new ApplyService();
  const batchService = new ApplyBatchService(
    jobsRepository,
    applicationsRepository,
    resumesRepository,
    matchScoringService,
    applyService
  );

  const worker = new Worker(
    queueName,
    async (job) => {
      const payload = job.data as BatchRunInput;
      logger.info({ jobId: job.id, payload }, "Starting apply batch queue job");
      return batchService.run(payload);
    },
    {
      connection: { url: env.REDIS_URL },
      concurrency: 1
    }
  );

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id }, "Apply batch job completed");
  });

  worker.on("failed", (job, error) => {
    logger.error({ jobId: job?.id, error }, "Apply batch job failed");
  });

  workerStarted = true;
}

export async function enqueueApplyBatch(payload: BatchRunInput) {
  return applyQueue.add("apply-batch", payload, {
    jobId: `apply-batch-${Date.now()}`
  });
}

