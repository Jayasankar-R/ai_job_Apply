import type { Request, Response } from "express";
import { z } from "zod";
import { enqueueApplyBatch } from "../../infra/queue/apply-queue.js";
import type { BatchRunInput } from "./batch-service.js";

const batchSchema = z.object({
  sources: z.array(z.enum(["NAUKRI", "LINKEDIN"])).min(1).default(["NAUKRI", "LINKEDIN"]),
  limit: z.coerce.number().int().positive().max(500).default(100),
  minScoreToApply: z.coerce.number().min(0).max(100).default(70),
  maxApplies: z.coerce.number().int().min(0).max(50).default(10),
  dryRun: z.boolean().optional().default(false)
});

export class ApplyBatchEnqueueController {
  enqueue = async (req: Request, res: Response) => {
    const body = batchSchema.parse(req.body ?? {});
    const job = await enqueueApplyBatch(body as BatchRunInput);
    res.status(202).json({ data: { enqueued: true, jobId: job.id } });
  };
}

