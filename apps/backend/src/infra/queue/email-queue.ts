import { Queue, Worker } from "bullmq";
import { env } from "../../core/config/env.js";
import { logger } from "../../core/logger/logger.js";
import { prisma } from "../../core/db/prisma.js";
import { GmailEmailService } from "../../modules/recruiter-messages/email.service.js";
import { checkRateLimit } from "../../core/infra/rate-limit/redis-rate-limiter.js";

const queueName = "email-outreach";
const emailService = new GmailEmailService();

export const emailQueue = new Queue(queueName, {
  connection: {
    url: env.REDIS_URL
  },
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5_000
    },
    removeOnComplete: true,
    removeOnFail: false
  }
});

let workerStarted = false;

export function startEmailWorker(): void {
  if (workerStarted) return;

  const worker = new Worker(
    queueName,
    async (job) => {
      const { recruiterMessageId } = job.data;
      logger.info({ recruiterMessageId }, "Processing outreach email job");

      const message = await prisma.recruiterMessage.findUnique({
        where: { id: recruiterMessageId },
        include: { user: true }
      });

      if (!message) {
        throw new Error(`Recruiter message with ID ${recruiterMessageId} not found`);
      }

      // Safety pacing: global + per-user throttle (prevents spikes even if many are queued).
      const globalRl = await checkRateLimit({
        key: "outreach:global",
        limit: env.OUTREACH_MAX_PER_MIN_GLOBAL,
        windowMs: 60_000
      });
      if (!globalRl.ok) {
        const delay = globalRl.resetInMs + Math.floor(Math.random() * 2_000);
        logger.warn({ recruiterMessageId, delayMs: delay }, "Global outreach rate-limit hit; sleeping");
        await new Promise((r) => setTimeout(r, delay));
      }

      const userRl = await checkRateLimit({
        key: `outreach:user:${message.userId}`,
        limit: env.OUTREACH_MAX_PER_MIN_PER_USER,
        windowMs: 60_000
      });
      if (!userRl.ok) {
        const delay = userRl.resetInMs + Math.floor(Math.random() * 2_000);
        logger.warn({ recruiterMessageId, userId: message.userId, delayMs: delay }, "User outreach rate-limit hit; sleeping");
        await new Promise((r) => setTimeout(r, delay));
      }

      // Safeguard against duplicate sending
      if (message.status === "SENT") {
        logger.warn({ recruiterMessageId }, "Email already sent, skipping to prevent duplicate outreach");
        return { skipped: true };
      }

      const recipientEmail = message.recipientEmail;
      if (!recipientEmail) {
        throw new Error(`Recipient email address is missing for message ${recruiterMessageId}`);
      }

      // Generate HTML body using the outreach-template if template wrapping is desired
      // We will import it here to avoid circular dependencies
      const { generateOutreachEmailHtml } = await import(
        "../../modules/recruiter-messages/templates/outreach-template.js"
      );

      const html = generateOutreachEmailHtml(
        message.recipientName || "Hiring Manager",
        message.content,
        message.user.fullName || "Applicant",
        message.user.email
      );

      // Send the email
      const { messageId } = await emailService.sendEmail(message.userId, {
        to: recipientEmail,
        subject: message.subject || "Application Inquiry",
        html
      });

      // Update message status in the DB
      await prisma.recruiterMessage.update({
        where: { id: recruiterMessageId },
        data: {
          status: "SENT",
          sentAt: new Date(),
          emailMessageId: messageId,
          error: null
        }
      });

      logger.info(
        { recruiterMessageId, messageId },
        "Outreach email job processed and status updated to SENT"
      );
      return { success: true, messageId };
    },
    {
      connection: {
        url: env.REDIS_URL
      },
      concurrency: 1
    }
  );

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id, data: job.data }, "Outreach email job completed successfully");
  });

  worker.on("failed", async (job, error) => {
    logger.error(
      { jobId: job?.id, data: job?.data, error: error.message },
      "Outreach email job failed"
    );

    if (job) {
      const { recruiterMessageId } = job.data;
      const isFinalAttempt = job.attemptsMade >= (job.opts.attempts || 3);

      if (isFinalAttempt) {
        try {
          await prisma.recruiterMessage.update({
            where: { id: recruiterMessageId },
            data: {
              status: "FAILED",
              error: error.message
            }
          });
          logger.info(
            { recruiterMessageId },
            "Outreach email marked as FAILED in database after final queue attempt"
          );
        } catch (dbErr) {
          logger.error(
            { recruiterMessageId, dbError: dbErr },
            "Failed to update recruiter message status to FAILED in database"
          );
        }
      }
    }
  });

  workerStarted = true;
  logger.info("BullMQ Email Outreach worker started");
}
