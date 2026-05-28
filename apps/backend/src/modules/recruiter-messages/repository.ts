import { prisma } from "../../core/db/prisma.js";
import { RecruiterMessageStatus } from "@prisma/client";

export type CreateOutreachInput = {
  userId: string;
  jobId: string;
  applicationId?: string;
  resumeId?: string;
  subject?: string;
  content: string;
  recipientEmail: string;
  recipientName?: string;
};

export class RecruiterMessagesRepository {
  async upsertGmailCredential(params: {
    userId: string;
    email: string;
    accessToken: string;
    refreshToken: string;
    tokenExpiry: Date;
  }) {
    return prisma.gmailCredential.upsert({
      where: { userId: params.userId },
      update: {
        email: params.email,
        accessToken: params.accessToken,
        refreshToken: params.refreshToken,
        tokenExpiry: params.tokenExpiry
      },
      create: {
        userId: params.userId,
        email: params.email,
        accessToken: params.accessToken,
        refreshToken: params.refreshToken,
        tokenExpiry: params.tokenExpiry
      }
    });
  }

  async getGmailCredential(userId: string) {
    return prisma.gmailCredential.findUnique({
      where: { userId }
    });
  }

  async deleteGmailCredential(userId: string) {
    return prisma.gmailCredential.delete({
      where: { userId }
    });
  }

  async createRecruiterMessage(input: CreateOutreachInput) {
    return prisma.recruiterMessage.create({
      data: {
        userId: input.userId,
        jobId: input.jobId,
        applicationId: input.applicationId,
        resumeId: input.resumeId,
        subject: input.subject,
        content: input.content,
        recipientEmail: input.recipientEmail,
        recipientName: input.recipientName,
        status: RecruiterMessageStatus.QUEUED,
        channel: "email",
        model: "manual"
      }
    });
  }

  async getRecruiterMessage(id: string) {
    return prisma.recruiterMessage.findUnique({
      where: { id }
    });
  }

  async listRecruiterMessagesForUser(userId: string) {
    return prisma.recruiterMessage.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" }
    });
  }

  // To prevent duplicates, find any message that has been SENT or is currently QUEUED
  // for the specified application or recipient email.
  async findExistingSentOrQueuedMessage(params: {
    userId: string;
    applicationId?: string;
    recipientEmail?: string;
  }) {
    const { userId, applicationId, recipientEmail } = params;

    const orConditions: any[] = [];
    if (applicationId) {
      orConditions.push({ applicationId });
    }
    if (recipientEmail) {
      orConditions.push({ recipientEmail });
    }

    if (orConditions.length === 0) return null;

    return prisma.recruiterMessage.findFirst({
      where: {
        userId,
        status: {
          in: [RecruiterMessageStatus.QUEUED, RecruiterMessageStatus.SENT]
        },
        OR: orConditions
      }
    });
  }
}
