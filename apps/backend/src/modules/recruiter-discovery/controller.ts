import { Request, Response } from "express";
import { z } from "zod";
import { getCurrentUserId } from "../../core/context/current-user.js";
import { RecruiterDiscoveryService } from "./service.js";

const discoverSchema = z.object({
  domain: z.string().min(1),
  jobId: z.string().optional().nullable(),
});

const listSchema = z.object({
  domain: z.string().optional(),
  company: z.string().optional(),
  jobId: z.string().optional(),
});

const validateSchema = z.object({
  email: z.string().email(),
});

const fallbackSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  domain: z.string().min(1),
  company: z.string().min(1),
  title: z.string().optional().nullable(),
  jobId: z.string().optional().nullable(),
});

export class RecruiterDiscoveryController {
  constructor(private readonly service: RecruiterDiscoveryService) {}

  discoverRecruiters = async (req: Request, res: Response) => {
    const { domain, jobId } = discoverSchema.parse(req.body);
    const userId = getCurrentUserId();
    
    const recruiters = await this.service.discoverRecruiters(userId, domain, jobId);
    res.status(200).json({ data: recruiters });
  };

  listRecruiters = async (req: Request, res: Response) => {
    const filters = listSchema.parse(req.query);
    const userId = getCurrentUserId();

    const recruiters = await this.service.listRecruiters(userId, filters);
    res.status(200).json({ data: recruiters });
  };

  validateEmail = async (req: Request, res: Response) => {
    const { email } = validateSchema.parse(req.body);
    
    const result = await this.service.validateEmail(email);
    res.status(200).json({ data: result });
  };

  generateFallback = async (req: Request, res: Response) => {
    const body = fallbackSchema.parse(req.body);
    const userId = getCurrentUserId();

    const result = await this.service.generateFallbackRecruiter({
      ...body,
      userId,
    });
    res.status(200).json({ data: result });
  };
}
