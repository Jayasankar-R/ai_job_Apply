import { JobSource } from "@prisma/client";
import { JobsRepository } from "./repository.js";

export type ListJobsQuery = {
  company?: string;
  title?: string;
  limit?: number;
};

export type CreateJobPayload = {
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
  publishedAt?: string;
};

export class JobsService {
  constructor(private readonly jobsRepository: JobsRepository) {}

  async listJobs(query: ListJobsQuery) {
    return this.jobsRepository.list({
      company: query.company,
      title: query.title,
      limit: query.limit ?? 25
    });
  }

  async createJob(payload: CreateJobPayload) {
    return this.jobsRepository.create({
      ...payload,
      publishedAt: payload.publishedAt ? new Date(payload.publishedAt) : undefined
    });
  }
}
