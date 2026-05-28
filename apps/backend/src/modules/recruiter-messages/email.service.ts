import { google } from "googleapis";
import { prisma } from "../../core/db/prisma.js";
import { env } from "../../core/config/env.js";
import { logger } from "../../core/logger/logger.js";
import { AppError } from "../../core/errors/app-error.js";

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface EmailService {
  sendEmail(userId: string, options: SendEmailOptions): Promise<{ messageId: string }>;
}

export class GmailEmailService implements EmailService {
  async sendEmail(userId: string, options: SendEmailOptions): Promise<{ messageId: string }> {
    // 1. Get credentials from DB
    const credential = await prisma.gmailCredential.findUnique({
      where: { userId }
    });

    if (!credential) {
      throw new AppError(
        "Gmail is not connected. Please connect your Gmail account via OAuth first.",
        400,
        "GMAIL_NOT_CONNECTED"
      );
    }

    const clientId = env.GOOGLE_CLIENT_ID;
    const clientSecret = env.GOOGLE_CLIENT_SECRET;
    const redirectUri = env.GOOGLE_REDIRECT_URI;

    if (!clientId || !clientSecret) {
      throw new AppError(
        "Google OAuth credentials are not configured on the backend.",
        500,
        "GOOGLE_OAUTH_MISSING_CONFIG"
      );
    }

    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

    oauth2Client.setCredentials({
      access_token: credential.accessToken,
      refresh_token: credential.refreshToken,
      expiry_date: credential.tokenExpiry.getTime()
    });

    // 2. Check if token is expired, and refresh if needed
    // Add 1 minute buffer to expiration time to avoid race conditions
    const isExpired = credential.tokenExpiry.getTime() - 60_000 <= Date.now();
    if (isExpired) {
      logger.info({ userId }, "Gmail access token is expired or close to expiring, refreshing...");
      try {
        const { credentials } = await oauth2Client.refreshAccessToken();
        const newAccessToken = credentials.access_token;
        const newExpiryDate = credentials.expiry_date;

        if (newAccessToken && newExpiryDate) {
          // Update DB with the new credentials
          await prisma.gmailCredential.update({
            where: { userId },
            data: {
              accessToken: newAccessToken,
              tokenExpiry: new Date(newExpiryDate)
            }
          });
          oauth2Client.setCredentials({
            access_token: newAccessToken,
            refresh_token: credential.refreshToken,
            expiry_date: newExpiryDate
          });
          logger.info({ userId }, "Gmail access token refreshed and persisted successfully");
        }
      } catch (err) {
        logger.error({ userId, error: err }, "Failed to refresh Gmail access token");
        throw new AppError(
          "Failed to refresh Gmail access token. Please re-authenticate your Gmail account.",
          401,
          "GMAIL_AUTH_REFRESH_FAILED"
        );
      }
    }

    // 3. Send email using Gmail API
    const gmail = google.gmail({ version: "v1", auth: oauth2Client });

    // Format MIME raw email string
    const rawEmail = this.buildRawEmail(
      credential.email,
      options.to,
      options.subject,
      options.html,
      options.text
    );

    try {
      const response = await gmail.users.messages.send({
        userId: "me",
        requestBody: {
          raw: rawEmail
        }
      });

      const messageId = response.data.id;
      if (!messageId) {
        throw new Error("Gmail API did not return a message ID");
      }

      logger.info({ userId, messageId }, "Outreach email sent successfully via Gmail API");
      return { messageId };
    } catch (err) {
      logger.error({ userId, error: err }, "Failed to send email via Gmail API");
      throw new AppError(`Gmail API send failed: ${(err as Error).message}`, 500, "GMAIL_SEND_FAILED");
    }
  }

  private buildRawEmail(
    from: string,
    to: string,
    subject: string,
    html: string,
    text?: string
  ): string {
    const boundary = "__boundary_relation__";
    const nl = "\r\n";

    const parts = [
      `From: ${from}`,
      `To: ${to}`,
      `Subject: ${subject}`,
      "MIME-Version: 1.0",
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      "",
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      "Content-Transfer-Encoding: base64",
      "",
      Buffer.from(text || this.stripHtml(html)).toString("base64"),
      "",
      `--${boundary}`,
      'Content-Type: text/html; charset="UTF-8"',
      "Content-Transfer-Encoding: base64",
      "",
      Buffer.from(html).toString("base64"),
      "",
      `--${boundary}--`
    ];

    const utf8Message = parts.join(nl);

    // Base64URL encode the whole raw MIME string
    return Buffer.from(utf8Message)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  }

  private stripHtml(html: string): string {
    return html.replace(/<[^>]*>?/gm, "");
  }
}
