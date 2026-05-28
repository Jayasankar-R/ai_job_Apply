import { JobSource, Prisma } from "@prisma/client";
import { prisma } from "../../core/db/prisma.js";

export type CreateJobInput = {
  source: JobSource;
  sourceJobId: string;
  sourceUrl: string;
  title: string;
  company: string;
  location?: string;
  description: string;
  employmentType?: string;
  compensation?: string;
  requiredSkills?: string[];
  publishedAt?: Date;
};

const defaultJobSelect = {
  id: true,
  source: true,
  sourceJobId: true,
  sourceUrl: true,
  title: true,
  company: true,
  location: true,
  isActive: true,
  ingestedAt: true
} satisfies Prisma.JobSelect;

const jobForScoringSelect = {
  id: true,
  source: true,
  sourceJobId: true,
  sourceUrl: true,
  title: true,
  company: true,
  location: true,
  description: true,
  requiredSkills: true,
  isActive: true,
  ingestedAt: true,
  createdAt: true,
  updatedAt: true
} satisfies Prisma.JobSelect;

export class JobsRepository {
  async list(params: { company?: string; title?: string; limit: number }) {
    const { company, title, limit } = params;
    return prisma.job.findMany({
      where: {
        company: company
          ? {
              contains: company,
              mode: "insensitive"
            }
          : undefined,
        title: title
          ? {
              contains: title,
              mode: "insensitive"
            }
          : undefined
      },
      orderBy: {
        ingestedAt: "desc"
      },
      take: limit,
      select: defaultJobSelect
    });
  }

  async create(input: CreateJobInput) {
    return prisma.job.upsert({
      where: {
        source_sourceJobId: {
          source: input.source,
          sourceJobId: input.sourceJobId
        }
      },
      update: {
        sourceUrl: input.sourceUrl,
        title: input.title,
        company: input.company,
        location: input.location,
        description: input.description,
        employmentType: input.employmentType,
        compensation: input.compensation,
        requiredSkills: input.requiredSkills ?? [],
        publishedAt: input.publishedAt,
        isActive: true
      },
      create: {
        source: input.source,
        sourceJobId: input.sourceJobId,
        sourceUrl: input.sourceUrl,
        title: input.title,
        company: input.company,
        location: input.location,
        description: input.description,
        employmentType: input.employmentType,
        compensation: input.compensation,
        requiredSkills: input.requiredSkills ?? [],
        publishedAt: input.publishedAt
      },
      select: defaultJobSelect
    });
  }

  async listForSources(params: { sources: JobSource[]; limit: number }) {
    const { sources, limit } = params;
    return prisma.job.findMany({
      where: { source: { in: sources }, isActive: true },
      orderBy: { ingestedAt: "desc" },
      take: limit,
      select: jobForScoringSelect
    });
  }
}
