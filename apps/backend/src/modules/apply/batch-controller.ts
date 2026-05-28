import type { Request, Response } from "express";
import { z } from "zod";
import type { ApplyBatchService } from "./batch-service.js";

const batchSchema = z.object({
  sources: z.array(z.enum(["NAUKRI", "LINKEDIN"])).min(1).default(["NAUKRI", "LINKEDIN"]),
  limit: z.coerce.number().int().positive().max(500).default(50),
  minScoreToApply: z.coerce.number().min(0).max(100).default(70),
  maxApplies: z.coerce.number().int().min(0).max(50).default(5),
  dryRun: z.boolean().optional().default(false)
});

export class ApplyBatchController {
  constructor(private readonly batchService: ApplyBatchService) {}

  run = async (req: Request, res: Response) => {
    const body = batchSchema.parse(req.body ?? {});
    const result = await this.batchService.run(body);
    res.status(200).json({ data: result });
  };
}

