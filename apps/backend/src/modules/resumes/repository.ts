import { Prisma } from "@prisma/client";
import { prisma } from "../../core/db/prisma.js";
import { ParsedResume } from "./parser.js";

export type CreateResumeInput = {
  userId: string;
  fileName: string;
  fileUrl: string;
  extractedText: string;
  parsed: ParsedResume;
};

const resumeSelect = {
  id: true,
  userId: true,
  fileName: true,
  fileUrl: true,
  extractedText: true,
  parsedSkills: true,
  parsingMeta: true,
  createdAt: true
} satisfies Prisma.ResumeSelect;

export class ResumesRepository {
  async create(input: CreateResumeInput) {
    return prisma.resume.create({
      data: {
        userId: input.userId,
        fileName: input.fileName,
        fileUrl: input.fileUrl,
        extractedText: input.extractedText,
        parsedSkills: input.parsed.skills,
        parsingMeta: {
          experience: input.parsed.experience,
          education: input.parsed.education,
          technologies: input.parsed.technologies
        }
      },
      select: resumeSelect
    });
  }

  async findLatestByUser(userId: string) {
    return prisma.resume.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: resumeSelect
    });
  }
}
