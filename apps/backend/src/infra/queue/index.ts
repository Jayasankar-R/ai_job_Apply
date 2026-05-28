export type QueueJobName =
  | "sync-jobs"
  | "score-match"
  | "generate-cover-letter"
  | "send-email"
  | "apply-batch";

export { enqueueAllSourceSyncs, enqueueSourceSync, startIngestionWorker } from "./ingestion-queue.js";
export { emailQueue, startEmailWorker } from "./email-queue.js";
export { applyQueue, enqueueApplyBatch, startApplyWorker } from "./apply-queue.js";
