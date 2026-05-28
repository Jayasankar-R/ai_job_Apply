import { Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../../core/errors/app-error.js";
import { getCurrentUserId } from "../../core/context/current-user.js";
import { ResumesService } from "./service.js";

const parseResumeBodySchema = z.object({
  fileUrl: z.string().url().optional()
});

export class ResumesController {
  constructor(private readonly resumesService: ResumesService) {}

  parseResume = async (req: Request, res: Response) => {
    const body = parseResumeBodySchema.parse(req.body);
    const file = req.file;

    if (!file) {
      throw new AppError("Missing resume file upload", 400, "MISSING_RESUME_FILE");
    }

    const userId = getCurrentUserId();
    const result = await this.resumesService.parseAndStore({
      userId,
      fileName: file.originalname,
      fileBuffer: file.buffer,
      fileUrl: body.fileUrl
    });

    res.status(201).json({ data: result });
  };
}
