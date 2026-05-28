import { Request, Response } from "express";
import { z } from "zod";
import { JobSource } from "@prisma/client";
import { JobsService } from "./service.js";

const listJobsQuerySchema = z.object({
  company: z.string().optional(),
  title: z.string().optional(),
  limit: z.coerce.number().int().positive().max(100).optional()
});

const createJobBodySchema = z.object({
  source: z.nativeEnum(JobSource),
  sourceJobId: z.string().min(1),
  sourceUrl: z.string().url(),
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().optional(),
  description: z.string().min(1),
  employmentType: z.string().optional(),
  compensation: z.string().optional(),
  requiredSkills: z.array(z.string()).optional(),
  publishedAt: z.string().datetime().optional()
});

export class JobsController {
  constructor(private readonly jobsService: JobsService) {}

  listJobs = async (req: Request, res: Response) => {
    const query = listJobsQuerySchema.parse(req.query);
    const jobs = await this.jobsService.listJobs(query);
    res.status(200).json({ data: jobs });
  };

  createJob = async (req: Request, res: Response) => {
    const body = createJobBodySchema.parse(req.body);
    const job = await this.jobsService.createJob(body);
    res.status(201).json({ data: job });
  };
}
