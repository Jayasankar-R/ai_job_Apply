import { google } from "googleapis";
import { env } from "../../core/config/env.js";
import { AppError } from "../../core/errors/app-error.js";
import { logger } from "../../core/logger/logger.js";
import { emailQueue } from "../../infra/queue/email-queue.js";
import { CreateOutreachInput, RecruiterMessagesRepository } from "./repository.js";
import { prisma } from "../../core/db/prisma.js";

export class RecruiterMessagesService {
  constructor(private readonly repository: RecruiterMessagesRepository) {}

  private getOAuth2Client() {
    const clientId = env.GOOGLE_CLIENT_ID;
    const clientSecret = env.GOOGLE_CLIENT_SECRET;
    const redirectUri = env.GOOGLE_REDIRECT_URI;

    if (!clientId || !clientSecret || !redirectUri) {
      throw new AppError(
        "Google OAuth credentials are not fully configured in your .env file. Please check GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI.",
        500,
        "GOOGLE_OAUTH_MISSING_CONFIG"
      );
    }

    return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  }

  async getAuthUrl(): Promise<string> {
    const oauth2Client = this.getOAuth2Client();

    const scopes = [
      "https://www.googleapis.com/auth/gmail.send",
      "https://www.googleapis.com/auth/userinfo.email"
    ];

    return oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: scopes,
      prompt: "consent" // Forces refresh token to be returned every time
    });
  }

  async handleCallback(userId: string, code: string): Promise<string> {
    const oauth2Client = this.getOAuth2Client();

    try {
      const { tokens } = await oauth2Client.getToken(code);
      oauth2Client.setCredentials(tokens);

      const accessToken = tokens.access_token;
      const refreshToken = tokens.refresh_token;
      const expiryDate = tokens.expiry_date;

      if (!accessToken || !expiryDate) {
        throw new Error("Failed to retrieve valid OAuth2 access token or expiry date");
      }

      // Fetch the connected user's Gmail address from userinfo endpoint
      const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
      const userinfo = await oauth2.userinfo.get();
      const gmailAddress = userinfo.data.email;

      if (!gmailAddress) {
        throw new Error("Failed to retrieve email address from Google Profile");
      }

      // Refresh token is only returned on the first consent flow.
      // If we didn't receive a refresh token (due to subsequent logins), we'll keep the existing one in the database.
      let finalRefreshToken = refreshToken;
      if (!finalRefreshToken) {
        const existing = await this.repository.getGmailCredential(userId);
        if (existing) {
          finalRefreshToken = existing.refreshToken;
        } else {
          throw new AppError(
            "Refresh token was not returned by Google. Please disconnect and reconnect your account, or revoke application access in your Google Account Settings to force consent.",
            400,
            "GMAIL_OAUTH_MISSING_REFRESH_TOKEN"
          );
        }
      }

      await this.repository.upsertGmailCredential({
        userId,
        email: gmailAddress,
        accessToken,
        refreshToken: finalRefreshToken,
        tokenExpiry: new Date(expiryDate)
      });

      logger.info({ userId, email: gmailAddress }, "Gmail account securely connected via OAuth2");
      return gmailAddress;
    } catch (err) {
      logger.error({ userId, error: err }, "Failed to handle Google OAuth callback");
      if (err instanceof AppError) throw err;
      throw new AppError(
        `Failed to authenticate with Google: ${(err as Error).message}`,
        400,
        "GOOGLE_AUTH_FAILED"
      );
    }
  }

  async getStatus(userId: string) {
    const credential = await this.repository.getGmailCredential(userId);
    if (!credential) {
      return { connected: false };
    }
    return {
      connected: true,
      email: credential.email,
      connectedAt: credential.createdAt
    };
  }

  async disconnect(userId: string): Promise<void> {
    try {
      await this.repository.deleteGmailCredential(userId);
      logger.info({ userId }, "Gmail account disconnected successfully");
    } catch (err) {
      logger.error({ userId, error: err }, "Failed to delete Gmail credentials");
      throw new AppError("Failed to disconnect Gmail account.", 500, "GMAIL_DISCONNECT_FAILED");
    }
  }
  private async getSetting(key: string, fallback: any): Promise<any> {
    const setting = await prisma.systemSetting.findUnique({
      where: { key }
    });
    if (!setting) return fallback;
    if (typeof fallback === "boolean") {
      return setting.value.toLowerCase() === "true" || setting.value === "1";
    }
    if (typeof fallback === "number") {
      return Number(setting.value);
    }
    return setting.value;
  }

  async enqueueOutreach(userId: string, input: Omit<CreateOutreachInput, "userId"> & { status?: "DRAFT" | "QUEUED"; delayMs?: number }) {
    // 1. Verify that Gmail is connected first
    const status = await this.getStatus(userId);
    if (!status.connected) {
      throw new AppError(
        "Gmail is not connected. Please connect your Gmail account securely first.",
        400,
        "GMAIL_NOT_CONNECTED"
      );
    }

    // 2. Rolling 24h Daily Send Cap (dynamic settings lookup)
    const dailyLimit = await this.getSetting("outreach_daily_limit", env.OUTREACH_DAILY_LIMIT);
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const sentCountIn24h = await prisma.recruiterMessage.count({
      where: {
        userId,
        status: "SENT",
        sentAt: { gte: twentyFourHoursAgo }
      }
    });

    if (sentCountIn24h >= dailyLimit) {
      throw new AppError(
        `Safe automation daily limit reached. You can send a maximum of ${dailyLimit} emails per 24 hours. Current count: ${sentCountIn24h}`,
        400,
        "DAILY_CAP_EXCEEDED"
      );
    }

    // 3. 30-day Duplicate Outreach Prevention (checks exact email & domain)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const emailDomain = input.recipientEmail.split("@")[1]?.toLowerCase();

    const duplicateMessage = await prisma.recruiterMessage.findFirst({
      where: {
        userId,
        createdAt: { gte: thirtyDaysAgo },
        status: { in: ["QUEUED", "SENT"] },
        OR: [
          { recipientEmail: { equals: input.recipientEmail, mode: "insensitive" } },
          emailDomain ? { recipientEmail: { endsWith: `@${emailDomain}`, mode: "insensitive" } } : {}
        ].filter(Boolean) as any
      }
    });

    if (duplicateMessage) {
      throw new AppError(
        `Duplicate outreach prevention: You have already contacted ${input.recipientEmail} or another recruiter at the domain ${emailDomain} in the last 30 days.`,
        400,
        "DUPLICATE_OUTREACH_PREVENTED"
      );
    }

    // 4. Determine status: Respect human approval mode
    const humanApprovalActive = await this.getSetting("outreach_human_approval", env.OUTREACH_HUMAN_APPROVAL);
    const msgStatus = (input.status === "DRAFT" || humanApprovalActive) ? "DRAFT" : "QUEUED";

    const message = await prisma.recruiterMessage.create({
      data: {
        userId,
        jobId: input.jobId,
        applicationId: input.applicationId,
        resumeId: input.resumeId,
        subject: input.subject,
        content: input.content,
        recipientEmail: input.recipientEmail,
        recipientName: input.recipientName,
        status: msgStatus,
        channel: "email",
        model: "manual"
      }
    });

    // Create audit log for creation
    await prisma.auditLog.create({
      data: {
        userId,
        action: "OUTREACH_CREATED",
        details: `Outreach email to ${input.recipientEmail} created with status ${msgStatus}.`
      }
    });

    // 5. Push job onto BullMQ if enqueued
    if (msgStatus === "QUEUED") {
      const minDelay = await this.getSetting("outreach_min_delay_ms", env.OUTREACH_MIN_DELAY_MS);
      // Pacing throttle: Add randomized delay offset between 0 and 10 seconds
      const randomOffset = Math.floor(Math.random() * 10000);
      const finalDelay = (input.delayMs ?? 0) + minDelay + randomOffset;

      await emailQueue.add(
        `outreach-${message.id}`,
        { recruiterMessageId: message.id },
        {
          jobId: `outreach-${message.id}`,
          delay: finalDelay
        }
      );
      
      await prisma.auditLog.create({
        data: {
          userId,
          action: "OUTREACH_ENQUEUED",
          details: `Outreach email for ${input.recipientEmail} approved & enqueued in dispatch queue with delay of ${finalDelay}ms.`
        }
      });

      logger.info(
        { userId, recruiterMessageId: message.id, delayMs: finalDelay },
        "Outreach recruiter message successfully enqueued in BullMQ"
      );
    } else {
      logger.info(
        { userId, recruiterMessageId: message.id },
        "Outreach recruiter message saved as draft awaiting human approval"
      );
    }

    return message;
  }

  async sendDraftMessage(userId: string, messageId: string, delayMs?: number) {
    // 1. Verify message exists and belongs to user
    const message = await prisma.recruiterMessage.findUnique({
      where: { id: messageId }
    });

    if (!message || message.userId !== userId) {
      throw new AppError("Outreach message not found", 404, "MESSAGE_NOT_FOUND");
    }

    if (message.status !== "DRAFT" && message.status !== "FAILED") {
      throw new AppError("Message is already sent or queued", 400, "INVALID_MESSAGE_STATUS");
    }

    // 2. Daily Cap check before sending
    const dailyLimit = await this.getSetting("outreach_daily_limit", env.OUTREACH_DAILY_LIMIT);
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const sentCountIn24h = await prisma.recruiterMessage.count({
      where: {
        userId,
        status: "SENT",
        sentAt: { gte: twentyFourHoursAgo }
      }
    });

    if (sentCountIn24h >= dailyLimit) {
      throw new AppError(
        `Safe automation daily limit reached. You can send a maximum of ${dailyLimit} emails per 24 hours.`,
        400,
        "DAILY_CAP_EXCEEDED"
      );
    }

    // 3. Update status to QUEUED
    const updatedMessage = await prisma.recruiterMessage.update({
      where: { id: messageId },
      data: {
        status: "QUEUED",
        error: null
      }
    });

    // 4. Push job onto BullMQ with pacing delays
    const minDelay = await this.getSetting("outreach_min_delay_ms", env.OUTREACH_MIN_DELAY_MS);
    const randomOffset = Math.floor(Math.random() * 10000);
    const finalDelay = (delayMs ?? 0) + minDelay + randomOffset;

    await emailQueue.add(
      `outreach-${message.id}`,
      { recruiterMessageId: message.id },
      {
        jobId: `outreach-${message.id}`,
        delay: finalDelay
      }
    );

    // Write audit log
    await prisma.auditLog.create({
      data: {
        userId,
        action: "OUTREACH_APPROVED",
        details: `Draft outreach message ${messageId} approved and enqueued for ${message.recipientEmail} with dispatch delay of ${finalDelay}ms.`
      }
    });

    logger.info(
      { userId, recruiterMessageId: message.id, delayMs: finalDelay },
      "Outreach recruiter message approved and enqueued in BullMQ"
    );

    return updatedMessage;
  }

  async listMessages(userId: string) {
    return this.repository.listRecruiterMessagesForUser(userId);
  }
}

