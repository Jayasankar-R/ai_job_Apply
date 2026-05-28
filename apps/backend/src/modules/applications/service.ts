import { ApplicationStatus } from "@prisma/client";
import { ApplicationsRepository } from "./repository.js";

export type ListApplicationsQuery = {
  status?: ApplicationStatus;
  company?: string;
  role?: string;
  minMatchScore?: number;
  limit?: number;
};

export type CreateApplicationPayload = {
  jobId: string;
  resumeId?: string;
  status?: ApplicationStatus;
  notes?: string;
};

export type UpdateApplicationStatusPayload = {
  status: ApplicationStatus;
  notes?: string;
};

export class ApplicationsService {
  constructor(private readonly applicationsRepository: ApplicationsRepository) {}

  async listForUser(userId: string, query: ListApplicationsQuery) {
    return this.applicationsRepository.listByUser({
      userId,
      status: query.status,
      company: query.company,
      role: query.role,
      minMatchScore: query.minMatchScore,
      limit: query.limit ?? 25
    });
  }

  async createForUser(userId: string, payload: CreateApplicationPayload) {
    return this.applicationsRepository.create({
      userId,
      jobId: payload.jobId,
      resumeId: payload.resumeId,
      status: payload.status,
      notes: payload.notes
    });
  }

  async updateStatusForUser(
    userId: string,
    applicationId: string,
    payload: UpdateApplicationStatusPayload
  ) {
    return this.applicationsRepository.updateStatus({
      userId,
      applicationId,
      status: payload.status,
      notes: payload.notes
    });
  }
}
