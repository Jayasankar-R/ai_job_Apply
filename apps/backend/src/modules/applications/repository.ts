import { ApplicationStatus, Prisma } from "@prisma/client";
import { prisma } from "../../core/db/prisma.js";
import { AppError } from "../../core/errors/app-error.js";

export type CreateApplicationInput = {
  userId: string;
  jobId: string;
  resumeId?: string;
  status?: ApplicationStatus;
  notes?: string;
};

const applicationSelect = {
  id: true,
  userId: true,
  jobId: true,
  resumeId: true,
  status: true,
  matchScore: true,
  missingSkills: true,
  appliedAt: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  job: true
} satisfies Prisma.ApplicationSelect;

export class ApplicationsRepository {
  async listByUser(params: {
    userId: string;
    status?: ApplicationStatus;
    company?: string;
    role?: string;
    minMatchScore?: number;
    limit: number;
  }) {
    const { userId, status, company, role, minMatchScore, limit } = params;
    return prisma.application.findMany({
      where: {
        userId,
        status,
        matchScore: minMatchScore === undefined ? undefined : { gte: minMatchScore },
        job: {
          company: company
            ? {
                contains: company,
                mode: "insensitive"
              }
            : undefined,
          title: role
            ? {
                contains: role,
                mode: "insensitive"
              }
            : undefined
        }
      },
      orderBy: {
        updatedAt: "desc"
      },
      take: limit,
      select: applicationSelect
    });
  }

  async create(input: CreateApplicationInput) {
    return prisma.application.create({
      data: {
        userId: input.userId,
        jobId: input.jobId,
        resumeId: input.resumeId,
        status: input.status ?? ApplicationStatus.SAVED,
        notes: input.notes,
        missingSkills: []
      },
      select: applicationSelect
    });
  }

  async updateStatus(params: {
    userId: string;
    applicationId: string;
    status: ApplicationStatus;
    notes?: string;
  }) {
    const existing = await prisma.application.findFirst({
      where: {
        id: params.applicationId,
        userId: params.userId
      },
      select: { id: true }
    });

    if (!existing) {
      throw new AppError("Application not found", 404, "APPLICATION_NOT_FOUND");
    }

    return prisma.application.update({
      where: {
        id: params.applicationId
      },
      data: {
        status: params.status,
        notes: params.notes,
        appliedAt: params.status === ApplicationStatus.APPLIED ? new Date() : undefined
      },
      select: applicationSelect
    });
  }

  async upsertMatch(params: {
    userId: string;
    jobId: string;
    matchScore: number | null;
    missingSkills: string[];
    status?: ApplicationStatus;
    notes?: string | null;
  }) {
    return prisma.application.upsert({
      where: {
        userId_jobId: {
          userId: params.userId,
          jobId: params.jobId
        }
      },
      update: {
        matchScore: params.matchScore,
        missingSkills: params.missingSkills,
        status: params.status,
        notes: params.notes ?? undefined
      },
      create: {
        userId: params.userId,
        jobId: params.jobId,
        status: params.status ?? ApplicationStatus.SAVED,
        matchScore: params.matchScore,
        missingSkills: params.missingSkills,
        notes: params.notes ?? undefined
      },
      select: applicationSelect
    });
  }
}
