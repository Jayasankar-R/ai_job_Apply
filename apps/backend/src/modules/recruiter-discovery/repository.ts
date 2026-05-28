import { prisma } from "../../core/db/prisma.js";

export type CreateOrUpdateRecruiterInput = {
  userId: string;
  jobId?: string | null;
  email: string;
  name?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  company: string;
  domain: string;
  title?: string | null;
  source: string;
  isValid?: boolean | null;
  validationLog?: any;
};

export class RecruiterDiscoveryRepository {
  async upsertRecruiter(input: CreateOrUpdateRecruiterInput) {
    const data = {
      userId: input.userId,
      jobId: input.jobId,
      name: input.name,
      firstName: input.firstName,
      lastName: input.lastName,
      company: input.company,
      domain: input.domain,
      title: input.title,
      source: input.source,
      isValid: input.isValid,
      validationLog: input.validationLog ?? undefined,
    };

    return prisma.recruiter.upsert({
      where: { email: input.email },
      update: data,
      create: {
        ...data,
        email: input.email,
      },
    });
  }

  async getRecruiterByEmail(email: string) {
    return prisma.recruiter.findUnique({
      where: { email },
    });
  }

  async listRecruiters(
    userId: string,
    filters: { domain?: string; company?: string; jobId?: string } = {}
  ) {
    const { domain, company, jobId } = filters;
    const where: any = { userId };

    if (domain) {
      where.domain = { equals: domain, mode: "insensitive" };
    }
    if (company) {
      where.company = { contains: company, mode: "insensitive" };
    }
    if (jobId) {
      where.jobId = jobId;
    }

    return prisma.recruiter.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
  }
}
