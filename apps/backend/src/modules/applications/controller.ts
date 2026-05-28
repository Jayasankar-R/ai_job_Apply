import { ApplicationStatus } from "@prisma/client";
import { Request, Response } from "express";
import { z } from "zod";
import { getCurrentUserId } from "../../core/context/current-user.js";
import { ApplicationsService } from "./service.js";

const listApplicationsQuerySchema = z.object({
  status: z.nativeEnum(ApplicationStatus).optional(),
  company: z.string().optional(),
  role: z.string().optional(),
  minMatchScore: z.coerce.number().min(0).max(100).optional(),
  limit: z.coerce.number().int().positive().max(100).optional()
});

const createApplicationBodySchema = z.object({
  jobId: z.string().min(1),
  resumeId: z.string().min(1).optional(),
  status: z.nativeEnum(ApplicationStatus).optional(),
  notes: z.string().optional()
});

const updateApplicationStatusBodySchema = z.object({
  status: z.nativeEnum(ApplicationStatus),
  notes: z.string().optional()
});

const applicationParamsSchema = z.object({
  applicationId: z.string().min(1)
});

export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  listApplications = async (req: Request, res: Response) => {
    const query = listApplicationsQuerySchema.parse(req.query);
    const userId = getCurrentUserId();
    const applications = await this.applicationsService.listForUser(userId, query);
    res.status(200).json({ data: applications });
  };

  createApplication = async (req: Request, res: Response) => {
    const body = createApplicationBodySchema.parse(req.body);
    const userId = getCurrentUserId();
    const application = await this.applicationsService.createForUser(userId, body);
    res.status(201).json({ data: application });
  };

  updateApplicationStatus = async (req: Request, res: Response) => {
    const params = applicationParamsSchema.parse(req.params);
    const body = updateApplicationStatusBodySchema.parse(req.body);
    const userId = getCurrentUserId();
    const application = await this.applicationsService.updateStatusForUser(
      userId,
      params.applicationId,
      body
    );
    res.status(200).json({ data: application });
  };
}
