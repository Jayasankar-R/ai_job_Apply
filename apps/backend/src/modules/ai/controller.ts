import { Request, Response } from "express";
import { z } from "zod";
import { AiService } from "./service.js";

const matchScoreSchema = z.object({
  resumeText: z.string().min(1),
  jobTitle: z.string().min(1),
  company: z.string().min(1),
  jobDescription: z.string().min(1),
  requiredSkills: z.array(z.string()).optional()
});

const coverLetterSchema = z.object({
  fullName: z.string().min(1),
  email: z.string().email().optional(),
  jobTitle: z.string().min(1),
  company: z.string().min(1),
  jobDescription: z.string().min(1),
  resumeText: z.string().min(1),
  tone: z.enum(["professional", "friendly", "confident"]).optional()
});

const recruiterEmailSchema = z.object({
  fullName: z.string().min(1),
  email: z.string().email().optional(),
  jobTitle: z.string().min(1),
  company: z.string().min(1),
  recruiterName: z.string().optional(),
  resumeHighlights: z.array(z.string().min(1)).min(1),
  tone: z.enum(["professional", "friendly", "concise"]).optional()
});

export class AiController {
  constructor(private readonly aiService: AiService) {}

  scoreMatch = async (req: Request, res: Response) => {
    const body = matchScoreSchema.parse(req.body);
    const result = await this.aiService.scoreResumeMatch(body);
    res.status(200).json({ data: result });
  };

  generateCoverLetter = async (req: Request, res: Response) => {
    const body = coverLetterSchema.parse(req.body);
    const result = await this.aiService.generateCoverLetter(body);
    res.status(200).json({ data: result });
  };

  generateRecruiterEmail = async (req: Request, res: Response) => {
    const body = recruiterEmailSchema.parse(req.body);
    const result = await this.aiService.generateRecruiterEmail(body);
    res.status(200).json({ data: result });
  };
}
