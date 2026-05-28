import { JobSource } from "@prisma/client";
import { AppError } from "../../core/errors/app-error.js";
import { logger } from "../../core/logger/logger.js";
import { getCurrentUserId } from "../../core/context/current-user.js";
import { prisma } from "../../core/db/prisma.js";
import { SafeBrowserService } from "../ingestion/safe-browser.js";
import { promises as fs } from "fs";

export type ApplyPlatform = "NAUKRI" | "LINKEDIN";

type ApplyInput = {
  platform: ApplyPlatform;
  jobUrl: string;
  jobId?: string;
};

function fileUrlToPath(fileUrl: string): string | null {
  if (fileUrl.startsWith("file://")) return fileUrl.replace("file://", "");
  return null;
}

export class ApplyService {
  async triggerManualLogin(platform: ApplyPlatform) {
    if (platform === "NAUKRI") {
      // Naukri: successful login typically shows profile/menu elements
      return SafeBrowserService.triggerManualLogin(
        JobSource.NAUKRI,
        "https://www.naukri.com/nlogin/login",
        // Use multiple selectors since Naukri UI varies by account/rollout.
        [
          "a[href*='logout']",
          "text=/logout/i",
          ".nI-gNb-user",
          ".nI-gNb-menu",
          ".nI-gNb-drawer__icon",
          "[data-testid='user-name']"
        ]
      );
    }

    // LinkedIn: successful login typically shows global nav profile/me
    return SafeBrowserService.triggerManualLogin(
      JobSource.LINKEDIN,
      "https://www.linkedin.com/login",
      [
        // Common LinkedIn logged-in indicators (varies by rollout)
        ".global-nav__me",
        "img.global-nav__me-photo",
        "a[href*='/feed/']",
        "a[href*='/mynetwork/']",
        "header.global-nav",
        "nav[aria-label='Primary Navigation']",
        // Legacy/alternate
        "a[data-control-name='identity_welcome_message']",
        "a[href*='logout']"
      ]
    );
  }

  async apply(input: ApplyInput) {
    const userId = getCurrentUserId();
    const startedAt = new Date();
    let browserResources:
      | {
          context: { close: () => Promise<void> };
          browser: { close: () => Promise<void> };
        }
      | undefined;

    try {
      const latestResume = await prisma.resume.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
        select: { fileUrl: true, extractedText: true }
      });

      if (!latestResume) {
        throw new AppError("No resume found. Upload a resume first.", 400, "RESUME_NOT_FOUND");
      }

      const resumeDiskPath = fileUrlToPath(latestResume.fileUrl);
      if (!resumeDiskPath) {
        throw new AppError(
          "Resume file is not stored on disk yet. Re-upload your resume.",
          400,
          "RESUME_NOT_ON_DISK"
        );
      }

      const platformEnum = input.platform === "NAUKRI" ? JobSource.NAUKRI : JobSource.LINKEDIN;
      const statePath = SafeBrowserService.getStorageStatePath(platformEnum);
      const hasState = await fs
        .access(statePath)
        .then(() => true)
        .catch(() => false);

      if (!hasState) {
        throw new AppError(
          `No saved login session for ${input.platform}. Run /api/v1/apply/manual-login first.`,
          400,
          "LOGIN_REQUIRED"
        );
      }

      const { browser, context, page } = await SafeBrowserService.launchContextFromStorageState(platformEnum, {
        headless: false
      });
      browserResources = { browser, context };

      await page.goto(input.jobUrl, { waitUntil: "domcontentloaded", timeout: 90_000 });
      await SafeBrowserService.randomDelay(1);
      await SafeBrowserService.checkCaptcha(page, platformEnum);

      // Best-effort: find an Apply button and click it.
      const applyButtonCandidates = [
        "text=/\\bApply\\b/i",
        "text=/\\bApply Now\\b/i",
        "button:has-text('Apply')",
        "a:has-text('Apply')",
        "[data-test*='apply']",
        "[aria-label*='Apply']"
      ];

      for (const sel of applyButtonCandidates) {
        const loc = page.locator(sel).first();
        if (await loc.isVisible().catch(() => false)) {
          await loc.click({ timeout: 5_000 }).catch(() => undefined);
          break;
        }
      }

      await SafeBrowserService.randomDelay(1);
      await SafeBrowserService.checkCaptcha(page, platformEnum);

      // Resume upload: try common file inputs
      const fileInputs = [
        "input[type='file']",
        "input[name*='resume' i][type='file']",
        "input[id*='resume' i][type='file']"
      ];

      let uploaded = false;
      for (const sel of fileInputs) {
        const fileInput = page.locator(sel).first();
        if (await fileInput.isVisible().catch(() => false)) {
          await fileInput.setInputFiles(resumeDiskPath).catch(() => undefined);
          uploaded = true;
          break;
        }
      }

      // Submit: for these platforms, forms vary. We click submit if present.
      const submitCandidates = [
        "button:has-text('Submit')",
        "button:has-text('Save')",
        "button:has-text('Continue')",
        "text=/\\bSubmit\\b/i"
      ];

      let submitted = false;
      for (const sel of submitCandidates) {
        const btn = page.locator(sel).first();
        if (await btn.isVisible().catch(() => false)) {
          await btn.click({ timeout: 5_000 }).catch(() => undefined);
          submitted = true;
          break;
        }
      }

      // Final captcha check after submission attempt
      await SafeBrowserService.checkCaptcha(page, platformEnum);

      logger.info(
        { platform: input.platform, uploaded, submitted },
        "Auto-apply attempt completed (best-effort)"
      );

      const result = {
        platform: input.platform,
        uploadedResume: uploaded,
        submitted,
        note:
          "Best-effort automation. If the site asks for OTP/CAPTCHA or extra fields, complete them in the opened browser window and submit manually."
      };

      await prisma.auditLog.create({
        data: {
          userId,
          action: "AUTO_APPLY_ATTEMPT",
          details: submitted
            ? `Auto-apply submitted for ${input.platform}`
            : `Auto-apply attempted but not submitted for ${input.platform}`,
          metadata: {
            jobId: input.jobId,
            jobUrl: input.jobUrl,
            platform: input.platform,
            startedAt: startedAt.toISOString(),
            finishedAt: new Date().toISOString(),
            uploadedResume: uploaded,
            submitted
          }
        }
      });

      return result;
    } catch (err) {
      await prisma.auditLog.create({
        data: {
          userId,
          action: "AUTO_APPLY_FAILED",
          details: `Auto-apply failed for ${input.platform}: ${(err as Error)?.message ?? String(err)}`,
          metadata: {
            jobId: input.jobId,
            jobUrl: input.jobUrl,
            platform: input.platform,
            startedAt: startedAt.toISOString(),
            finishedAt: new Date().toISOString(),
            error: (err as Error)?.message ?? String(err)
          }
        }
      });
      throw err;
    } finally {
      await browserResources?.context.close().catch(() => undefined);
      await browserResources?.browser.close().catch(() => undefined);
    }
  }
}

