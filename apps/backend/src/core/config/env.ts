import { config } from "dotenv";
import { z } from "zod";

config();

const envStringToBoolean = z.preprocess((val) => {
  if (typeof val === "string") {
    if (val.toLowerCase() === "true" || val === "1") return true;
    if (val.toLowerCase() === "false" || val === "0") return false;
  }
  return val;
}, z.boolean());

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  DEFAULT_USER_ID: z.string().min(1).default("local-user"),
  DEFAULT_USER_EMAIL: z.string().email().default("local.user@aijobfind.dev"),
  DEFAULT_USER_NAME: z.string().min(1).default("Local User"),
  OPENROUTER_API_KEY: z.string().min(1),
  OPENROUTER_MODEL: z.string().default("anthropic/claude-3.5-sonnet"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  SCRAPE_CRON: z.string().default("0 */3 * * *"),
  SCRAPE_CRON_LINKEDIN: z.string().default(""),
  SCRAPE_CRON_NAUKRI: z.string().default(""),
  SCRAPE_CRON_INSTAHYRE: z.string().default(""),
  GREENHOUSE_BOARD_TOKENS: z.string().default(""),
  LEVER_COMPANIES: z.string().default(""),
  LINKEDIN_JOBS_URL: z.string().default(""),
  NAUKRI_JOBS_URL: z.string().default(""),
  INSTAHYRE_JOBS_URL: z.string().default(""),
  YC_JOBS_URL: z.string().default("https://www.ycombinator.com/jobs"),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().optional(),
  HUNTER_API_KEY: z.string().optional(),
  APOLLO_API_KEY: z.string().optional(),

  // Safe Scraping & Browser Automation Configuration
  SCRAPE_HEADLESS: envStringToBoolean.default(true),
  SCRAPE_MIN_DELAY_MS: z.coerce.number().default(1000),
  SCRAPE_MAX_DELAY_MS: z.coerce.number().default(4000),
  SCRAPE_CONCURRENCY: z.coerce.number().default(1),
  SCRAPE_MAX_RETRIES: z.coerce.number().default(3),
  PLAYWRIGHT_PROFILES_DIR: z.string().default("./storage/profiles"),
  SCRAPE_SCREENSHOTS_DIR: z.string().default("./storage/screenshots"),
  SCRAPE_BLOCK_RESOURCES: envStringToBoolean.default(false),

  // Conservative queue throttling / rate limits
  SCRAPE_GLOBAL_MAX_PER_MIN: z.coerce.number().default(3),
  SCRAPE_LINKEDIN_MAX_PER_HOUR: z.coerce.number().default(20),
  SCRAPE_NAUKRI_MAX_PER_HOUR: z.coerce.number().default(30),
  SCRAPE_INSTAHYRE_MAX_PER_HOUR: z.coerce.number().default(30),

  // Auth/session safety
  SCRAPE_REQUIRE_AUTH_LINKEDIN: envStringToBoolean.default(true),
  SCRAPE_REQUIRE_AUTH_NAUKRI: envStringToBoolean.default(true),
  SCRAPE_REQUIRE_AUTH_INSTAHYRE: envStringToBoolean.default(true),

  // Safe Email Outreach & Automation Compliance Configuration
  OUTREACH_DAILY_LIMIT: z.coerce.number().default(50),
  OUTREACH_HUMAN_APPROVAL: envStringToBoolean.default(true),
  OUTREACH_MIN_DELAY_MS: z.coerce.number().default(5000),
  OUTREACH_MAX_PER_MIN_GLOBAL: z.coerce.number().default(6),
  OUTREACH_MAX_PER_MIN_PER_USER: z.coerce.number().default(3)
});

export const env = envSchema.parse(process.env);

