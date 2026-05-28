import { chromium, Browser, BrowserContext, Page } from "playwright";
import path from "path";
import { JobSource, ScraperSessionStatus } from "@prisma/client";
import { env } from "../../core/config/env.js";
import { prisma } from "../../core/db/prisma.js";
import { logger } from "../../core/logger/logger.js";
import { AppError } from "../../core/errors/app-error.js";

import { promises as dnsFs } from "fs";

export class SafeBrowserService {
  private static getProfileDir(platform: JobSource): string {
    const baseDir = path.resolve(env.PLAYWRIGHT_PROFILES_DIR);
    return path.join(baseDir, platform.toLowerCase());
  }

  static getStorageStatePath(platform: JobSource): string {
    return path.join(this.getProfileDir(platform), "state.json");
  }

  private static async hardenDirPermissions(dir: string): Promise<void> {
    // Best-effort (works on macOS/Linux). On Windows this is a no-op.
    try {
      await dnsFs.chmod(dir, 0o700);
    } catch {
      // ignore
    }
  }

  /**
   * Spawns a persistent browser context with advanced stealth and safety mechanisms
   */
  static async launchContext(platform: JobSource, options?: { headless?: boolean }): Promise<{ context: BrowserContext; page: Page }> {
    const profileDir = this.getProfileDir(platform);
    
    // Ensure parent directory exists
    await dnsFs.mkdir(profileDir, { recursive: true });
    await this.hardenDirPermissions(profileDir);

    const isHeadless = options?.headless !== undefined ? options.headless : env.SCRAPE_HEADLESS;

    logger.info({ platform, headless: isHeadless, profileDir }, "Launching safe persistent browser context");

    const context = await chromium.launchPersistentContext(profileDir, {
      headless: isHeadless,
      viewport: { width: 1280, height: 800 },
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      args: [
        "--disable-blink-features=AutomationControlled",
        "--no-sandbox",
        "--disable-infobars",
        "--window-size=1280,800"
      ],
      ignoreHTTPSErrors: true
    });

    // Spoof navigator.webdriver
    await context.addInitScript(() => {
      Object.defineProperty(navigator, "webdriver", {
        get: () => false
      });
    });

    if (env.SCRAPE_BLOCK_RESOURCES) {
      // Reduce bandwidth + avoid aggressive parallel fetches. (Optional; can be disabled if it harms rendering.)
      await context.route("**/*", async (route) => {
        const type = route.request().resourceType();
        if (type === "image" || type === "media" || type === "font") {
          return route.abort();
        }
        return route.continue();
      });
    }

    const pages = context.pages();
    const page = pages.length > 0 ? pages[0]! : await context.newPage();

    return { context, page };
  }

  /**
   * Launches a non-persistent browser context using a saved storageState (cookies/localStorage).
   * This avoids "profile is already in use" errors from launchPersistentContext.
   */
  static async launchContextFromStorageState(
    platform: JobSource,
    options?: { headless?: boolean }
  ): Promise<{ browser: Browser; context: BrowserContext; page: Page }> {
    const isHeadless = options?.headless !== undefined ? options.headless : env.SCRAPE_HEADLESS;
    const statePath = this.getStorageStatePath(platform);

    // Ensure profile dir exists (state.json should be created by manual login flow)
    await dnsFs.mkdir(this.getProfileDir(platform), { recursive: true });

    const browser = await chromium.launch({
      headless: isHeadless,
      args: [
        "--disable-blink-features=AutomationControlled",
        "--no-sandbox",
        "--disable-infobars",
        "--window-size=1280,800"
      ]
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      ignoreHTTPSErrors: true,
      storageState: statePath
    });

    // Spoof navigator.webdriver
    await context.addInitScript(() => {
      Object.defineProperty(navigator, "webdriver", {
        get: () => false
      });
    });

    if (env.SCRAPE_BLOCK_RESOURCES) {
      await context.route("**/*", async (route) => {
        const type = route.request().resourceType();
        if (type === "image" || type === "media" || type === "font") {
          return route.abort();
        }
        return route.continue();
      });
    }

    const page = await context.newPage();
    return { browser, context, page };
  }

  /**
   * Dynamic randomized delay based on environmental boundaries
   */
  static async randomDelay(multiplier = 1): Promise<void> {
    const min = env.SCRAPE_MIN_DELAY_MS;
    const max = env.SCRAPE_MAX_DELAY_MS;
    const delay = Math.floor(Math.random() * (max - min + 1) + min) * multiplier;
    
    logger.debug({ delayMs: delay }, "Applying anti-detection delay");
    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  /**
   * Simulates typing in a realistic human-like fashion with variable keypress delays
   */
  static async humanType(page: Page, selector: string, text: string): Promise<void> {
    logger.info({ selector }, "Simulating human-like typing");
    await page.focus(selector);
    for (const char of text) {
      await page.type(selector, char);
      // Variable delay between 40ms and 140ms per keypress
      const keystrokeDelay = Math.floor(Math.random() * 100) + 40;
      await new Promise((resolve) => setTimeout(resolve, keystrokeDelay));
    }
    await this.randomDelay(0.5);
  }

  /**
   * Simulates human-like scrolling behavior (kinetic scrolling by random small segments)
   */
  static async humanScroll(page: Page, options?: { maxScrolls?: number }): Promise<void> {
    logger.info("Simulating human-like page scrolling");
    const scrolls = options?.maxScrolls ?? Math.floor(Math.random() * 4) + 3;
    
    for (let index = 0; index < scrolls; index += 1) {
      const scrollDistance = Math.floor(Math.random() * 300) + 150;
      await page.evaluate((dist) => {
        (globalThis as any).scrollBy(0, dist);
      }, scrollDistance);

      // Random wait between scrolls to mimic reading / reviewing
      const scrollDelay = Math.floor(Math.random() * 1000) + 500;
      await new Promise((resolve) => setTimeout(resolve, scrollDelay));
    }
  }

  /**
   * Detects CAPTCHA elements on active page. If detected, flags session, saves screenshot and throws.
   */
  static async checkCaptcha(page: Page, platform: JobSource): Promise<boolean> {
    const captchaIndicators = [
      "iframe[src*='recaptcha']",
      "iframe[src*='hcaptcha']",
      "div.g-recaptcha",
      "div.cf-turnstile",
      "iframe[src*='cloudflare']",
      "text=Please complete the security check",
      "text=Are you a human?",
      "text=Prove you are not a robot",
      "title=Security Check",
      "title=CAPTCHA"
    ];

    for (const indicator of captchaIndicators) {
      try {
        const isElementVisible = await page.locator(indicator).first().isVisible().catch(() => false);
        if (isElementVisible) {
          logger.warn({ platform, indicator }, "CAPTCHA challenge detected! Pausing automation.");

          // Flag session state
          await prisma.scraperSession.upsert({
            where: { platform },
            update: { status: ScraperSessionStatus.CAPTCHA_PAUSED, updatedAt: new Date() },
            create: { platform, profilePath: this.getProfileDir(platform), status: ScraperSessionStatus.CAPTCHA_PAUSED }
          });

          // Save screenshot for audit logging
          const storageDir = path.resolve(env.SCRAPE_SCREENSHOTS_DIR);
          await dnsFs.mkdir(storageDir, { recursive: true });
          await this.hardenDirPermissions(storageDir);
          const screenshotPath = path.join(storageDir, `captcha-${platform.toLowerCase()}-${Date.now()}.png`);
          await page.screenshot({ path: screenshotPath });

          // Audit Log
          await prisma.auditLog.create({
            data: {
              userId: env.DEFAULT_USER_ID,
              action: "CAPTCHA_DETECTED",
              details: `Scraper encountered CAPTCHA on platform ${platform}. Session paused.`,
              metadata: { platform, screenshotPath }
            }
          });

          throw new AppError(
            `CAPTCHA detected on ${platform}. Automation has been paused safely. Please log in manually or complete the CAPTCHA in headful mode.`,
            403,
            "CAPTCHA_PAUSED"
          );
        }
      } catch (err) {
        if (err instanceof AppError) throw err;
      }
    }

    return false;
  }

  /**
   * Validates if the user is authenticated, otherwise updates ScraperSession state
   */
  static async checkLoginStatus(page: Page, platform: JobSource, loginIndicatorSelector: string): Promise<boolean> {
    const isLoggedIn = await page.locator(loginIndicatorSelector).first().isVisible().catch(() => false);
    if (!isLoggedIn) {
      logger.warn({ platform }, "Session authentication expired or invalid");
      await prisma.scraperSession.upsert({
        where: { platform },
        update: { status: ScraperSessionStatus.EXPIRED, updatedAt: new Date() },
        create: { platform, profilePath: this.getProfileDir(platform), status: ScraperSessionStatus.EXPIRED }
      });
      return false;
    }

    // Keep active
    await prisma.scraperSession.upsert({
      where: { platform },
      update: { status: ScraperSessionStatus.ACTIVE, lastUsedAt: new Date() },
      create: { platform, profilePath: this.getProfileDir(platform), status: ScraperSessionStatus.ACTIVE }
    });
    return true;
  }

  /**
   * Dedicated manual login launcher. Opens a headful browser context, waits for manual user sign in,
   * saves session cookies upon exit.
   */
  static async triggerManualLogin(
    platform: JobSource,
    loginUrl: string,
    loginVerificationSelector: string | string[]
  ): Promise<void> {
    logger.info({ platform, loginUrl }, "Triggering manual login headful sequence");

    const { context, page } = await this.launchContext(platform, { headless: false });

    try {
      await page.goto(loginUrl, { waitUntil: "domcontentloaded", timeout: 90_000 });
      logger.info("Headful browser opened. Awaiting user manual login authentication...");

      // Wait up to 10 minutes (600,000ms) for the login verification element to appear.
      // The user can interact with the browser directly.
      const selectors = Array.isArray(loginVerificationSelector)
        ? loginVerificationSelector
        : [loginVerificationSelector];

      // Wait for ANY selector to become visible (different UI rollouts).
      await Promise.any(
        selectors.map((sel) => page.waitForSelector(sel, { timeout: 600_000, state: "visible" }))
      );

      logger.info({ platform }, "Manual login verified successfully! Saving session profiles...");

      // Save cookie state and storage state
      await context.storageState({ path: this.getStorageStatePath(platform) });

      await prisma.scraperSession.upsert({
        where: { platform },
        update: { status: ScraperSessionStatus.ACTIVE, lastUsedAt: new Date() },
        create: { platform, profilePath: this.getProfileDir(platform), status: ScraperSessionStatus.ACTIVE }
      });

      await prisma.auditLog.create({
        data: {
          userId: env.DEFAULT_USER_ID,
          action: "MANUAL_LOGIN_SUCCESS",
          details: `Successfully completed manual login and persisted authenticated session state for ${platform}.`
        }
      });
    } catch (err) {
      logger.error({ err, platform }, "Failed or timed out during manual headful login");
      throw new AppError(`Manual login session failed or timed out: ${(err as Error).message}`, 400, "MANUAL_LOGIN_FAILED");
    } finally {
      await context.close();
    }
  }
}
