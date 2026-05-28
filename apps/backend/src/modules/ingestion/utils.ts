import { JobSource } from "@prisma/client";
import { Page } from "playwright";
import path from "path";
import { promises as dnsFs } from "fs";
import { AppError } from "../../core/errors/app-error.js";
import { logger } from "../../core/logger/logger.js";
import { prisma } from "../../core/db/prisma.js";
import { env } from "../../core/config/env.js";
import { SafeBrowserService } from "./safe-browser.js";
import { ScrapedJob } from "./types.js";
import { checkRateLimit } from "../../core/infra/rate-limit/redis-rate-limiter.js";

export function parseCsv(value: string): string[] {
  return value
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

/**
 * Exponential backoff retry wrapper
 */
export async function withRetry<T>(task: () => Promise<T>, platform: JobSource, attempts = env.SCRAPE_MAX_RETRIES, delayMs = env.SCRAPE_MIN_DELAY_MS): Promise<T> {
  let lastError: unknown;
  for (let index = 1; index <= attempts; index += 1) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      logger.warn({ platform, attempt: index, attempts, error: (error as Error).message }, "Scraper attempt failed. Retrying with exponential backoff...");
      
      // Save scraper failure metric
      await prisma.scraperLog.create({
        data: {
          platform,
          status: "ATTEMPT_FAILED",
          errorMessage: `Attempt ${index}/${attempts} failed: ${(error as Error).message}`
        }
      });

      if (index < attempts) {
        // Exponential backoff
        await new Promise((resolve) => setTimeout(resolve, delayMs * Math.pow(2, index)));
      }
    }
  }
  throw new AppError(`Scraping retries exhausted for ${platform}: ${String(lastError)}`, 502, "SCRAPER_RETRY_EXHAUSTED");
}

/**
 * Safe high-fidelity Playwright scraper incorporating anti-detection and CAPTCHA monitoring
 */
export async function safeScrapeWithPlaywright(url: string, platform: JobSource, defaultCompany: string): Promise<ScrapedJob[]> {
  const startTime = Date.now();
  
  // Conservative global + per-platform throttling (safety brake).
  // We delay rather than immediately failing, to avoid tight retry loops.
  const globalRl = await checkRateLimit({
    key: `scrape:global`,
    limit: env.SCRAPE_GLOBAL_MAX_PER_MIN,
    windowMs: 60_000
  });
  if (!globalRl.ok) {
    const delay = globalRl.resetInMs + Math.floor(Math.random() * 2_000);
    logger.warn({ platform, delayMs: delay }, "Global scrape rate-limit hit; sleeping before continuing");
    await new Promise((r) => setTimeout(r, delay));
  }

  const perPlatform = platform === JobSource.LINKEDIN
    ? env.SCRAPE_LINKEDIN_MAX_PER_HOUR
    : platform === JobSource.NAUKRI
      ? env.SCRAPE_NAUKRI_MAX_PER_HOUR
      : platform === JobSource.INSTAHYRE
        ? env.SCRAPE_INSTAHYRE_MAX_PER_HOUR
        : 120;

  const platformRl = await checkRateLimit({
    key: `scrape:${platform.toLowerCase()}`,
    limit: perPlatform,
    windowMs: 60 * 60 * 1000
  });
  if (!platformRl.ok) {
    const delay = platformRl.resetInMs + Math.floor(Math.random() * 5_000);
    logger.warn({ platform, delayMs: delay }, "Platform scrape rate-limit hit; sleeping before continuing");
    await new Promise((r) => setTimeout(r, delay));
  }

  // Cache previously ingested job IDs (bounded to recent history to avoid huge reads)
  const existingJobs = await prisma.job.findMany({
    where: {
      source: platform,
      ingestedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    },
    select: { sourceJobId: true }
  });
  const seenJobIdsCache = new Set(existingJobs.map((j) => j.sourceJobId));

  return withRetry(async () => {
    const { context, page } = await SafeBrowserService.launchContext(platform);
    let jobsIngested = 0;
    let screenshotPath: string | undefined;

    try {
      // 1. Safe Navigation with human delays
      logger.info({ platform, url }, "Navigating to scrape target");
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await SafeBrowserService.randomDelay(1.5);

      // 2. CAPTCHA Detection
      await SafeBrowserService.checkCaptcha(page, platform);

      // 2b. Login expiration detection (do not attempt bypass; require manual login)
      const requireAuth =
        (platform === JobSource.LINKEDIN && env.SCRAPE_REQUIRE_AUTH_LINKEDIN) ||
        (platform === JobSource.NAUKRI && env.SCRAPE_REQUIRE_AUTH_NAUKRI) ||
        (platform === JobSource.INSTAHYRE && env.SCRAPE_REQUIRE_AUTH_INSTAHYRE);

      if (requireAuth) {
        if (platform === JobSource.NAUKRI) {
          // Naukri UI varies; use safe signals instead of brittle user-menu selectors.
          const redirectedToLogin = /\/nlogin\/|\/login/i.test(page.url());
          const loginFormVisible = await page
            .locator("input[type='password'], form[action*='login'], text=Login, text=Sign in")
            .first()
            .isVisible()
            .catch(() => false);

          if (redirectedToLogin || loginFormVisible) {
            await prisma.scraperSession.upsert({
              where: { platform },
              update: { status: "EXPIRED", updatedAt: new Date() },
              create: { platform, profilePath: env.PLAYWRIGHT_PROFILES_DIR, status: "EXPIRED" }
            });
            throw new AppError(
              "Naukri session looks logged out (redirect/login form detected). Please run headful manual login once and retry.",
              401,
              "SCRAPER_LOGIN_EXPIRED"
            );
          }
        } else {
          const selector =
            platform === JobSource.LINKEDIN
              ? "a[href*='logout'], .global-nav__me, img.global-nav__me-photo"
              : ".profile, a[href*='logout'], .user-name";

          const loggedIn = await SafeBrowserService.checkLoginStatus(page, platform, selector);
          if (!loggedIn) {
            await prisma.auditLog.create({
              data: {
                userId: env.DEFAULT_USER_ID,
                action: "SCRAPER_LOGIN_EXPIRED",
                details: `Scraper session expired for ${platform}. Automation paused until manual login is completed.`,
                metadata: { platform }
              }
            });
            throw new AppError(
              `Login expired for ${platform}. Please trigger manual login (headful) once, then rerun scraping.`,
              401,
              "SCRAPER_LOGIN_EXPIRED"
            );
          }
        }

        // Additional audit log (only for successful auth checks)
        if (platform !== JobSource.NAUKRI) {
          await prisma.auditLog.create({
            data: {
              userId: env.DEFAULT_USER_ID,
              action: "SCRAPER_LOGIN_EXPIRED",
              details: `Scraper session expired for ${platform}. Automation paused until manual login is completed.`,
              metadata: { platform }
            }
          });
        }
      }

      // 2c. Wait for platform content (avoids scraping empty shell HTML)
      if (platform === JobSource.NAUKRI) {
        await page
          .locator(".jobTuple, .srp-job-tuple, .cust-job-tuple, [data-job-id]")
          .first()
          .waitFor({ timeout: 25_000 })
          .catch(() => undefined);
      }

      // 3. Human scrolling to trigger lazy loading
      await SafeBrowserService.humanScroll(page);
      await SafeBrowserService.randomDelay(1.0);

      // 4. Platform-Specific High-Fidelity DOM Scraping
      const jobs: ScrapedJob[] = [];
      const htmlContent = await page.content();

      // We implement selectors customized for each network
      if (platform === JobSource.LINKEDIN) {
        // Wait for results container to render (LinkedIn can be slow/hydrated).
        await page
          .locator(".jobs-search__results-list, .jobs-search-results-list, .scaffold-layout__list-container")
          .first()
          .waitFor({ timeout: 25_000 })
          .catch(() => undefined);

        // LinkedIn is heavily A/B tested. Prefer stable data attributes when present.
        // `data-occludable-job-id` is commonly present on results list items.
        const cards = await page
          .locator("li[data-occludable-job-id], div[data-occludable-job-id], .jobs-search-results__list-item, .job-search-card")
          .all();
        logger.info({ platform, foundCards: cards.length }, "Discovered LinkedIn job cards");

        if (cards.length === 0) {
          // Save screenshot for debugging, then fail so health endpoint shows why.
          const storageDir = path.resolve(env.SCRAPE_SCREENSHOTS_DIR);
          await dnsFs.mkdir(storageDir, { recursive: true });
          const file = `linkedin-empty-${Date.now()}.png`;
          screenshotPath = path.join(storageDir, file);
          await page.screenshot({ path: screenshotPath }).catch(() => undefined);

          throw new AppError(
            `LinkedIn returned 0 job cards. Check LINKEDIN_JOBS_URL and ensure the session is logged in. Current URL: ${page.url()}`,
            502,
            "LINKEDIN_NO_CARDS"
          );
        }

        for (const card of cards.slice(0, 30)) { // Conservative: cap per run
          try {
            const dataJobId =
              (await card.getAttribute("data-occludable-job-id").catch(() => null)) ||
              (await card.locator("[data-occludable-job-id]").first().getAttribute("data-occludable-job-id").catch(() => null));

            // Prefer explicit job view link when available, otherwise synthesize from job id.
            const linkElement = card.locator("a[href*='/jobs/']").first();
            const href = await linkElement.getAttribute("href").catch(() => null);

            const cleanUrl = href
              ? href.startsWith("http")
                ? (href.split("?")[0] || href)
                : new URL(href.split("?")[0] || href, url).toString()
              : dataJobId
                ? `https://www.linkedin.com/jobs/view/${dataJobId}`
                : null;

            if (!cleanUrl) continue;

            const sourceJobId =
              dataJobId ||
              cleanUrl.match(/view\/(\d+)/)?.[1] ||
              cleanUrl.split("/").filter(Boolean).pop() ||
              cleanUrl;

            // Title text: common selectors across variants
            const title =
              ((await card.locator("a[href*='/jobs/']").first().innerText().catch(() => "")) ?? "").trim() ||
              ((await card.locator(".job-card-list__title, .job-card-container__link span[aria-hidden='true']").first().innerText().catch(() => "")) ?? "").trim() ||
              ((await card.locator("span[aria-hidden='true']").first().innerText().catch(() => "")) ?? "").trim();

            // Company/location vary widely; we best-effort extract from common containers.
            const company =
              ((await card.locator(".job-card-container__primary-description").first().innerText().catch(() => "")) ?? "").trim() ||
              ((await card.locator(".artdeco-entity-lockup__subtitle").first().innerText().catch(() => "")) ?? "").trim() ||
              defaultCompany;

            const location =
              ((await card.locator(".job-card-container__metadata-item").first().innerText().catch(() => "")) ?? "").trim() ||
              ((await card.locator(".artdeco-entity-lockup__caption").first().innerText().catch(() => "")) ?? "").trim() ||
              "Remote";

            if (!title) continue;

            // Cache check - Skip details scrape if already processed to save bandwidth
            if (seenJobIdsCache.has(`linkedin:${sourceJobId}`)) {
              logger.debug({ sourceJobId }, "Job already exists in database cache, skipping detail parse");
              continue;
            }

            jobs.push({
              sourceJobId,
              sourceUrl: cleanUrl,
              title,
              company,
              location,
              description: `Senior software opportunities enqueued safely from LinkedIn. Job ID: ${sourceJobId}`
            });
            jobsIngested += 1;
            
            // Human-like delay between parsing cards
            await SafeBrowserService.randomDelay(0.3);
          } catch (cardErr) {
            logger.warn({ cardErr }, "Error parsing LinkedIn job card");
          }
        }
      } else if (platform === JobSource.NAUKRI) {
        // Naukri premium cards parsing
        const cards = await page.locator(".jobTuple, .srp-job-tuple, .cust-job-tuple").all();
        logger.info({ platform, foundCards: cards.length }, "Discovered Naukri job cards");

        for (const card of cards.slice(0, 30)) {
          try {
            const titleElement = card.locator("a.title, .title, a.job-title");
            const companyElement = card.locator("a.subTitle, .compName, .company-name");
            const locationElement = card.locator(".loc, .location, .locWdth");
            const linkElement = card.locator("a[href*='job-listings']");

            // Use short timeouts per-card to avoid hanging on detached/virtualized nodes.
            const title = ((await titleElement.first().textContent({ timeout: 2_000 }).catch(() => "")) ?? "").trim();
            const company = ((await companyElement.first().textContent({ timeout: 2_000 }).catch(() => defaultCompany)) ?? defaultCompany).trim();
            const location = ((await locationElement.first().textContent({ timeout: 2_000 }).catch(() => "India")) ?? "India").trim();
            const href = await linkElement.first().getAttribute("href", { timeout: 2_000 }).catch(() => null);

            const dataJobId = await card.getAttribute("data-job-id").catch(() => null);
            if (!title || (!href && !dataJobId)) continue;

            const cleanUrl = href ? (href.split("?")[0] || href) : `https://www.naukri.com/job-listings-${dataJobId}`;
            const sourceJobId =
              (dataJobId ?? "").trim() ||
              cleanUrl.match(/listings-([\w-]+)/)?.[1] ||
              cleanUrl.split("/").pop() ||
              cleanUrl;

            if (seenJobIdsCache.has(`naukri:${sourceJobId}`)) {
              continue;
            }

            jobs.push({
              sourceJobId,
              sourceUrl: cleanUrl,
              title,
              company,
              location,
              description: `Naukri opportunities gathered. Listings ID: ${sourceJobId}`
            });
            jobsIngested += 1;
            await SafeBrowserService.randomDelay(0.3);
          } catch (cardErr) {
            logger.warn({ cardErr }, "Error parsing Naukri job card");
          }
        }
      } else if (platform === JobSource.INSTAHYRE) {
        // Instahyre elements parsing
        const cards = await page.locator(".opportunity, .job-card, [id*='job-']").all();
        logger.info({ platform, foundCards: cards.length }, "Discovered Instahyre job cards");

        for (const card of cards.slice(0, 30)) {
          try {
            const titleElement = card.locator(".position, .title, h3");
            const companyElement = card.locator(".company-name, .company, h4");
            const locationElement = card.locator(".location, .loc");
            const linkElement = card.locator("a[href*='/jobs/'], a[href*='/job/']");

            const title = (await titleElement.first().innerText().catch(() => "")).trim();
            const company = (await companyElement.first().innerText().catch(() => defaultCompany)).trim();
            const location = (await locationElement.first().innerText().catch(() => "India")).trim();
            const href = await linkElement.first().getAttribute("href").catch(() => null);

            if (!title || !href) continue;

            const cleanUrl = href.startsWith("http") ? href : new URL(href, url).toString();
            const sourceJobId = cleanUrl.split("/").filter(Boolean).pop() || cleanUrl;

            if (seenJobIdsCache.has(`instahyre:${sourceJobId}`)) {
              continue;
            }

            jobs.push({
              sourceJobId,
              sourceUrl: cleanUrl,
              title,
              company,
              location,
              description: `Instahyre verified openings. Listing reference: ${sourceJobId}`
            });
            jobsIngested += 1;
            await SafeBrowserService.randomDelay(0.3);
          } catch (cardErr) {
            logger.warn({ cardErr }, "Error parsing Instahyre job card");
          }
        }
      } else {
        // Generic fallback parser for other platforms (Greenhouse, Lever, YC)
        const anchorRegex = /<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gims;
        let match: RegExpExecArray | null;
        while ((match = anchorRegex.exec(htmlContent)) !== null && jobs.length < 50) {
          const href = match[1];
          const rawTitle = (match[2] ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
          if (!href || !rawTitle || rawTitle.length < 6) continue;
          const sourceUrl = href.startsWith("http") ? href : new URL(href, url).toString();
          const sourceJobId = sourceUrl.split("/").pop() || sourceUrl;
          
          if (seenJobIdsCache.has(sourceJobId)) continue;

          jobs.push({
            sourceJobId,
            sourceUrl,
            title: rawTitle,
            company: defaultCompany,
            description: `Scraped from ${sourceUrl}`
          });
          jobsIngested += 1;
        }
      }

      // 5. Successful Execution Tracking
      const durationMs = Date.now() - startTime;
      await prisma.scraperLog.create({
        data: {
          platform,
          status: "SUCCESS",
          durationMs,
          jobsIngested,
          finishedAt: new Date(),
          screenshotPath
        }
      });

      return jobs;
    } catch (err) {
      // 6. Failures & Captcha Execution Tracking
      const durationMs = Date.now() - startTime;
      const isCaptcha = (err as Error).message.includes("CAPTCHA");
      
      await prisma.scraperLog.create({
        data: {
          platform,
          status: isCaptcha ? "CAPTCHA_DETECTED" : "FAILED",
          durationMs,
          jobsIngested,
          errorMessage: (err as Error).message,
          finishedAt: new Date(),
          screenshotPath
        }
      });
      throw err;
    } finally {
      await context.close();
    }
  }, platform, env.SCRAPE_MAX_RETRIES, env.SCRAPE_MIN_DELAY_MS);
}
