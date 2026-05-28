import type { Request, Response } from "express";
import { z } from "zod";
import type { ApplyService } from "./service.js";

const manualLoginSchema = z.object({
  platform: z.enum(["NAUKRI", "LINKEDIN"])
});

const applySchema = z.object({
  platform: z.enum(["NAUKRI", "LINKEDIN"]),
  jobUrl: z.string().url(),
  jobId: z.string().optional()
});

export class ApplyController {
  constructor(private readonly applyService: ApplyService) {}

  manualLogin = async (req: Request, res: Response) => {
    const body = manualLoginSchema.parse(req.body);
    await this.applyService.triggerManualLogin(body.platform);
    res.status(200).json({ data: { status: "ok" } });
  };

  apply = async (req: Request, res: Response) => {
    const body = applySchema.parse(req.body);
    const result = await this.applyService.apply({
      platform: body.platform,
      jobUrl: body.jobUrl,
      jobId: body.jobId
    });
    res.status(200).json({ data: result });
  };
}

